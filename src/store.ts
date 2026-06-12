import { create } from "zustand";
import { useShallow } from "zustand/react/shallow";
import type {
  ChatMessage,
  Plan,
  Product,
  ProductConfig,
  Receipt,
  View,
} from "./data/types";
import {
  SEED_PRODUCTS,
  uid,
  blankProduct,
  permissionFromLibrary,
  jurisdictionFromLibrary,
} from "./data/seeds";
import {
  parseBrief,
  type ParsedBrief,
  planMessage,
  summaryMessage,
  listNames,
  parseMarketCodes,
  parsePermissionKeys,
  parseAgeRequest,
} from "./lib/assistant";
import { JURISDICTIONS } from "./data/jurisdictions";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export type UiVersion = "v1" | "v2" | "v25" | "v3" | "v4";

function storedUiVersion(): UiVersion {
  const v = typeof sessionStorage !== "undefined" ? sessionStorage.getItem("cs-ui-version") : null;
  return v === "v2" || v === "v25" || v === "v3" || v === "v4" ? v : "v1";
}

export interface LifecycleRun {
  target: "test" | "review";
  phase: "saving" | "promoting" | "confirming" | "done";
}

export interface EditingState {
  draft: ProductConfig;
  baseRevision: number;
  conflict: boolean;
  shakeNonce: number;
}

export interface PreviewRuntime {
  propagating: boolean;
  nonce: number;
}

interface StudioState {
  products: Record<string, Product>;
  order: string[];
  selectedId: string;
  view: View;
  plan: Plan;
  upgradeOpen: boolean;
  previewOpen: boolean;
  /** which product-experience exploration is active */
  uiVersion: UiVersion;

  lifecycle: Record<string, LifecycleRun | undefined>;
  editing: Record<string, EditingState | undefined>;
  previewRuntime: Record<string, PreviewRuntime>;
  previewParams: Record<string, { jurisdiction: string; testAge: number }>;
  assistantBusy: Record<string, boolean>;
  /** a parsed brief waiting on the market question */
  pendingBrief: Record<string, ParsedBrief | undefined>;

  select: (id: string) => void;
  setView: (v: View) => void;
  setUiVersion: (v: UiVersion) => void;
  setUpgradeOpen: (open: boolean) => void;
  setPreviewOpen: (open: boolean) => void;
  newProduct: () => void;
  startFresh: () => void;
  startNewSession: (productId: string) => void;
  sendBrief: (productId: string, text: string) => Promise<void>;
  pushToTest: (productId: string) => Promise<void>;
  submitForReview: (productId: string) => Promise<void>;
  simulateLprApproval: (productId: string) => void;
  simulateDashboardPublish: (productId: string) => void;
  removeProduct: (productId: string) => void;
  beginEdit: (productId: string) => void;
  updateEdit: (productId: string, fn: (draft: ProductConfig) => ProductConfig) => void;
  saveEdits: (productId: string) => Promise<void>;
  discardEdits: (productId: string) => void;
  simulateDashboardEdit: (productId: string) => void;
  reloadFromServer: (productId: string) => void;
  acquireSubscription: () => void;
  setPreviewParam: (productId: string, patch: Partial<{ jurisdiction: string; testAge: number }>) => void;
}

function updateProduct(
  state: StudioState,
  id: string,
  fn: (p: Product) => Product
): Pick<StudioState, "products"> {
  return { products: { ...state.products, [id]: fn(state.products[id]) } };
}

/** Appends to the current (last) session, creating one if needed; the
 *  first user message titles the session. */
function pushChat(p: Product, msg: ChatMessage): Product {
  let sessions = p.sessions;
  if (sessions.length === 0) {
    sessions = [{ id: uid("sess"), title: "", startedAt: new Date().toISOString(), messages: [] }];
  }
  const last = sessions[sessions.length - 1];
  let title = last.title;
  if (!title && msg.role === "user" && msg.kind === "text" && msg.text) {
    title = msg.text.length > 48 ? `${msg.text.slice(0, 48).trimEnd()}…` : msg.text;
  }
  const updated = { ...last, title, messages: [...last.messages, msg] };
  return { ...p, sessions: [...sessions.slice(0, -1), updated] };
}

/** Rewrites the current session's messages (thinking-line removal etc). */
function mapCurrentMessages(p: Product, fn: (msgs: ChatMessage[]) => ChatMessage[]): Product {
  if (p.sessions.length === 0) return p;
  const last = p.sessions[p.sessions.length - 1];
  return { ...p, sessions: [...p.sessions.slice(0, -1), { ...last, messages: fn(last.messages) }] };
}

function defaultPreviewParams(p: Product) {
  return {
    jurisdiction: p.config.jurisdictions[0]?.code ?? "GB",
    testAge: 12,
  };
}

export const useStudio = create<StudioState>((set, get) => {
  const addReceipt = (
    productId: string,
    tool: string,
    summary: string,
    payload: Record<string, unknown>,
    opts?: { inChat?: boolean; status?: Receipt["status"] }
  ): string => {
    const receiptId = uid("rcpt");
    set((state) => {
      const p = state.products[productId];
      const receipt: Receipt = {
        id: receiptId,
        tool,
        summary,
        payload,
        status: opts?.status ?? "pending",
        revision: p.serverRevision + 1,
        at: new Date().toISOString(),
      };
      let next: Product = { ...p, receipts: [...p.receipts, receipt] };
      if (opts?.inChat) {
        next = pushChat(next, { id: uid("msg"), role: "assistant", kind: "receipt", receiptId });
      }
      return updateProduct(state, productId, () => next);
    });
    return receiptId;
  };

  const confirmReceipt = (
    productId: string,
    receiptId: string,
    apply?: (p: Product) => Product,
    opts?: { bumpVersion?: boolean }
  ) => {
    set((state) =>
      updateProduct(state, productId, (p) => {
        const receipts = p.receipts.map((r) =>
          r.id === receiptId ? { ...r, status: "confirmed" as const } : r
        );
        // Config writes move the draft version; promotes and pre-promote
        // flushes only create a new server revision.
        const bump = opts?.bumpVersion ?? true;
        let next: Product = {
          ...p,
          receipts,
          serverRevision: p.serverRevision + 1,
          draftVersion: bump ? p.draftVersion + 1 : p.draftVersion,
        };
        if (apply) next = apply(next);
        return next;
      })
    );
  };

  // "fresh" mode (chosen on the welcome screen) survives reloads for the tab.
  const freshMode =
    typeof sessionStorage !== "undefined" && sessionStorage.getItem("cs-mode") === "fresh";
  const firstBlank = freshMode ? blankProduct() : null;
  const initialProducts = firstBlank ? [firstBlank] : SEED_PRODUCTS;

  return {
    products: Object.fromEntries(initialProducts.map((p) => [p.id, p])),
    order: initialProducts.map((p) => p.id),
    selectedId: firstBlank ? firstBlank.id : "aniimo",
    view: "build",
    plan: firstBlank
      ? { tier: "sandbox", subscriptionsTotal: 2, subscriptionsUsed: 0 }
      : { tier: "sandbox", subscriptionsTotal: 2, subscriptionsUsed: 2 },
    upgradeOpen: false,
    previewOpen: false,
    uiVersion: storedUiVersion(),
    lifecycle: {},
    editing: {},
    previewRuntime: {},
    previewParams: {},
    assistantBusy: {},
    pendingBrief: {},

    select: (id) => set({ selectedId: id, view: get().products[id].configured ? get().view : "build" }),
    setView: (view) => set({ view }),
    setUiVersion: (uiVersion) => {
      sessionStorage.setItem("cs-ui-version", uiVersion);
      set({ uiVersion });
    },
    setUpgradeOpen: (upgradeOpen) => set({ upgradeOpen }),
    setPreviewOpen: (previewOpen) => set({ previewOpen }),

    newProduct: () => {
      const blank = blankProduct();
      set((state) => ({
        products: { ...state.products, [blank.id]: blank },
        order: [...state.order, blank.id],
        selectedId: blank.id,
        view: "build",
      }));
    },

    // First-run path: an empty workspace with a clean plan, nothing seeded.
    startFresh: () => {
      const blank = blankProduct();
      set({
        products: { [blank.id]: blank },
        order: [blank.id],
        selectedId: blank.id,
        view: "build",
        plan: { tier: "sandbox", subscriptionsTotal: 2, subscriptionsUsed: 0 },
        upgradeOpen: false,
        previewOpen: false,
        lifecycle: {},
        editing: {},
        previewRuntime: {},
        previewParams: {},
        assistantBusy: {},
        pendingBrief: {},
      });
    },

    // Archives the current thread by starting a fresh one; history stays.
    startNewSession: (productId) => {
      if (get().assistantBusy[productId]) return;
      set((s) =>
        updateProduct(s, productId, (p) => {
          const last = p.sessions[p.sessions.length - 1];
          if (last && last.messages.length === 0) return p;
          return {
            ...p,
            sessions: [
              ...p.sessions,
              { id: uid("sess"), title: "", startedAt: new Date().toISOString(), messages: [] },
            ],
          };
        })
      );
    },

    sendBrief: async (productId, text) => {
      const { assistantBusy } = get();
      if (assistantBusy[productId]) return;
      set((s) => ({ assistantBusy: { ...s.assistantBusy, [productId]: true } }));

      set((s) =>
        updateProduct(s, productId, (p) =>
          pushChat(p, { id: uid("msg"), role: "user", kind: "text", text })
        )
      );

      // Configured products get targeted change writes, not a fresh setup.
      if (get().products[productId].configured) {
        const cur = get().products[productId];
        const newMarkets = parseMarketCodes(text).filter(
          (c) => !cur.config.jurisdictions.some((j) => j.code === c)
        );
        const ageReq = parseAgeRequest(text);
        const registeredKeys = cur.config.permissions.map((x) => x.key);
        const newPerms = parsePermissionKeys(text).filter(
          (k) => !registeredKeys.includes(k) && k !== ageReq?.permissionKey
        );

        const hasWrites =
          newMarkets.length > 0 ||
          newPerms.length > 0 ||
          (ageReq !== null && registeredKeys.includes(ageReq.permissionKey));

        const thinkId = uid("msg");
        set((s) =>
          updateProduct(s, productId, (p) =>
            pushChat(p, {
              id: thinkId,
              role: "assistant",
              kind: "thinking",
              text: "Checking neimo for what this changes",
            })
          )
        );
        await sleep(1300);
        set((s) =>
          updateProduct(s, productId, (p) =>
            mapCurrentMessages(p, (msgs) => msgs.filter((m) => m.id !== thinkId))
          )
        );

        if (!hasWrites) {
          set((s) =>
            updateProduct(s, productId, (p) =>
              pushChat(p, {
                id: uid("msg"),
                role: "assistant",
                kind: "text",
                text: `I can add launch markets, register permissions, or adjust permission ages for ${cur.config.name}. Try "add Germany" or "set chat to 16". For anything I write, you'll get a receipt here first and nothing moves past Test without you.`,
              })
            )
          );
          set((s) => ({ assistantBusy: { ...s.assistantBusy, [productId]: false } }));
          return;
        }

        let writes = 0;
        for (const code of newMarkets) {
          const j = jurisdictionFromLibrary(code, registeredKeys);
          const info = JURISDICTIONS[code];
          const r = addReceipt(
            productId,
            "save_jurisdiction",
            `${info.name}: consent at ${j.consentAge}${j.overrides.length ? `, ${j.overrides.length} override${j.overrides.length === 1 ? "" : "s"}` : ""}`,
            {
              jurisdiction: code,
              regulation: info.regulation,
              digital_consent_age: j.consentAge,
              overrides: j.overrides.map((o) => ({ permission: o.permissionKey, min_age: o.minAge })),
            },
            { inChat: true }
          );
          await sleep(800);
          confirmReceipt(productId, r, (p) => ({
            ...p,
            config: {
              ...p.config,
              jurisdictions: [...p.config.jurisdictions.filter((x) => x.code !== code), j],
            },
          }));
          writes++;
          await sleep(400);
        }

        if (newPerms.length > 0) {
          const merged = [
            ...get().products[productId].config.permissions,
            ...newPerms.map(permissionFromLibrary),
          ];
          const r = addReceipt(
            productId,
            "save_permissions",
            `Registered ${newPerms.length} new permission${newPerms.length === 1 ? "" : "s"}`,
            { permissions: merged.map((x) => ({ key: x.key, min_age: x.minAge, managed_by: x.managedBy })) },
            { inChat: true }
          );
          await sleep(800);
          confirmReceipt(productId, r, (p) => ({ ...p, config: { ...p.config, permissions: merged } }));
          writes++;
          await sleep(400);
        }

        if (ageReq && registeredKeys.includes(ageReq.permissionKey)) {
          const updated = get().products[productId].config.permissions.map((x) =>
            x.key === ageReq.permissionKey ? { ...x, minAge: ageReq.age } : x
          );
          const permName = updated.find((x) => x.key === ageReq.permissionKey)!.name;
          const r = addReceipt(
            productId,
            "save_permissions",
            `${permName} minimum age set to ${ageReq.age}`,
            { permissions: updated.map((x) => ({ key: x.key, min_age: x.minAge, managed_by: x.managedBy })) },
            { inChat: true }
          );
          await sleep(800);
          confirmReceipt(productId, r, (p) => ({ ...p, config: { ...p.config, permissions: updated } }));
          writes++;
        }

        const v = get().products[productId].draftVersion;
        set((s) =>
          updateProduct(s, productId, (p) =>
            pushChat(p, {
              id: uid("msg"),
              role: "assistant",
              kind: "summary",
              text: `Done: ${writes} confirmed write${writes === 1 ? "" : "s"}. The draft moved to v${v}, so Test is now behind. Push when you're ready and check the preview against your strictest market.`,
              suggestions: [
                { label: "Push to Test", action: "push-test" },
                { label: "Preview the age gate", action: "preview" },
              ],
            })
          )
        );
        set((s) => ({ assistantBusy: { ...s.assistantBusy, [productId]: false } }));
        return;
      }

      // A market answer to the pending question completes the stashed brief.
      const stashed = get().pendingBrief[productId];
      let brief = parseBrief(text);
      if (stashed) {
        const codes = parseMarketCodes(text);
        if (codes.length > 0) {
          brief = { ...stashed, markets: codes, marketsExplicit: true };
          set((s) => ({ pendingBrief: { ...s.pendingBrief, [productId]: undefined } }));
        } else {
          await sleep(600);
          set((s) =>
            updateProduct(s, productId, (p) =>
              pushChat(p, {
                id: uid("msg"),
                role: "assistant",
                kind: "text",
                text: `I didn't catch a market I know. Try country names — "UK and Brazil", "the US, Japan and France". I currently cover ${Object.values(JURISDICTIONS).map((j) => j.name).join(", ")}.`,
              })
            )
          );
          set((s) => ({ assistantBusy: { ...s.assistantBusy, [productId]: false } }));
          return;
        }
      }

      // Not a brief at all (a question, a greeting): answer, don't configure.
      if (!brief) {
        await sleep(700);
        set((s) =>
          updateProduct(s, productId, (p) =>
            pushChat(p, {
              id: uid("msg"),
              role: "assistant",
              kind: "text",
              text: `Tell me about the product itself and I'll draft the whole setup. The shape that works best: a name, who it's for, the features that need age gating, and where you launch. For example: "Starhaven is a space-trading game for teens with voice chat, launching in the UK and Brazil."`,
            })
          )
        );
        set((s) => ({ assistantBusy: { ...s.assistantBusy, [productId]: false } }));
        return;
      }

      if (!brief.marketsExplicit) {
        await sleep(800);
        set((s) =>
          updateProduct(s, productId, (p) =>
            pushChat(p, {
              id: uid("msg"),
              role: "assistant",
              kind: "text",
              text: `${brief.name} reads as a ${brief.audience === "mixed" ? "mixed-audience" : brief.audience} ${brief.category.toLowerCase()}. One thing before I write anything: which markets are you launching in first? That decides the consent ages and per-market rules I pull from neimo.`,
            })
          )
        );
        set((s) => ({
          pendingBrief: { ...s.pendingBrief, [productId]: brief },
          assistantBusy: { ...s.assistantBusy, [productId]: false },
        }));
        return;
      }

      const finalBrief = brief;
      const thinkingId = uid("msg");
      set((s) =>
        updateProduct(s, productId, (p) =>
          pushChat(p, {
            id: thinkingId,
            role: "assistant",
            kind: "thinking",
            text: `Consulting neimo for ${listNames(finalBrief.markets)}`,
          })
        )
      );
      await sleep(1600);

      // Replace thinking with the plan.
      set((s) =>
        updateProduct(s, productId, (p) =>
          mapCurrentMessages(p, (msgs) =>
            msgs
              .filter((m) => m.id !== thinkingId)
              .concat({ id: uid("msg"), role: "assistant", kind: "text", text: planMessage(brief) })
          )
        )
      );
      await sleep(900);

      // save_product
      const r1 = addReceipt(
        productId,
        "save_product",
        `Created ${brief.name}`,
        { name: brief.name, category: brief.category, description: text },
        { inChat: true }
      );
      await sleep(800);
      confirmReceipt(productId, r1, (p) => ({
        ...p,
        configured: true,
        config: { ...p.config, name: brief.name, category: brief.category, description: text },
      }));
      await sleep(450);

      // set_compliance_baseline
      const r2 = addReceipt(
        productId,
        "set_compliance_baseline",
        `${
          brief.audience === "mixed"
            ? "Mixed-audience"
            : brief.audience.charAt(0).toUpperCase() + brief.audience.slice(1)
        } baseline, ${brief.ageAssurance} age assurance`,
        {
          audience: brief.audience,
          default_consent_age: brief.defaultConsentAge,
          age_assurance: brief.ageAssurance,
          ...(brief.ageAssurance === "verified"
            ? {
                assurance_method: brief.assuranceMethod,
                assurance_confidence: brief.assuranceConfidence,
              }
            : {}),
          consent_method: brief.consentMethod,
        },
        { inChat: true }
      );
      await sleep(850);
      confirmReceipt(productId, r2, (p) => ({
        ...p,
        config: {
          ...p.config,
          baseline: {
            audience: brief.audience,
            defaultConsentAge: brief.defaultConsentAge,
            ageAssurance: brief.ageAssurance,
            assuranceMethod: brief.assuranceMethod,
            assuranceConfidence: brief.assuranceConfidence,
            consentMethod: brief.consentMethod,
            appealMethods: brief.markets.includes("US")
              ? ["id-scan", "ta-consent", "ssn-us"]
              : ["id-scan", "ta-consent"],
            parentAssistance:
              brief.audience === "children"
                ? ["email-ta", "qr-code", "otp-code"]
                : ["email-ta", "qr-code"],
            minAgeMode: "none",
            customMinAge: 13,
            dataLiteMode: brief.audience === "children",
            engineBaseline: "best-practice",
            multiProductApproval: false,
          },
        },
      }));
      await sleep(450);

      // save_permissions
      const perms = brief.permissionKeys.map(permissionFromLibrary);
      const r3 = addReceipt(
        productId,
        "save_permissions",
        `Registered ${perms.length} permission${perms.length === 1 ? "" : "s"}`,
        { permissions: perms.map((x) => ({ key: x.key, min_age: x.minAge, managed_by: x.managedBy })) },
        { inChat: true }
      );
      await sleep(850);
      confirmReceipt(productId, r3, (p) => ({ ...p, config: { ...p.config, permissions: perms } }));
      await sleep(450);

      // save_data_notices
      const rDn = addReceipt(
        productId,
        "save_data_notices",
        `Declared ${brief.dataNotices.length} collected data element${brief.dataNotices.length === 1 ? "" : "s"}`,
        { data_elements: brief.dataNotices },
        { inChat: true }
      );
      await sleep(750);
      confirmReceipt(productId, rDn, (p) => ({
        ...p,
        config: { ...p.config, dataNotices: brief.dataNotices },
      }));
      await sleep(450);

      // save_jurisdiction per market
      for (const code of brief.markets) {
        const j = jurisdictionFromLibrary(code, brief.permissionKeys);
        const info = JURISDICTIONS[code];
        const rj = addReceipt(
          productId,
          "save_jurisdiction",
          `${info.name}: consent at ${j.consentAge}${j.overrides.length ? `, ${j.overrides.length} override${j.overrides.length === 1 ? "" : "s"}` : ""}`,
          {
            jurisdiction: code,
            regulation: info.regulation,
            digital_consent_age: j.consentAge,
            overrides: j.overrides.map((o) => ({ permission: o.permissionKey, min_age: o.minAge })),
          },
          { inChat: true }
        );
        await sleep(800);
        confirmReceipt(productId, rj, (p) => ({
          ...p,
          config: {
            ...p.config,
            jurisdictions: [...p.config.jurisdictions.filter((x) => x.code !== code), j],
          },
        }));
        await sleep(400);
      }

      const version = get().products[productId].draftVersion;
      set((s) =>
        updateProduct(s, productId, (p) =>
          pushChat(p, {
            id: uid("msg"),
            role: "assistant",
            kind: "summary",
            text: summaryMessage(brief, version),
            suggestions: [
              { label: "Preview the age gate", action: "preview" },
              { label: "Push to Test", action: "push-test" },
              { label: "Open the inspector", action: "configure" },
            ],
          })
        )
      );
      set((s) => ({
        assistantBusy: { ...s.assistantBusy, [productId]: false },
        previewParams: {
          ...s.previewParams,
          [productId]: defaultPreviewParams(get().products[productId]),
        },
      }));
    },

    pushToTest: async (productId) => {
      if (get().lifecycle[productId]) return;
      const start = get().products[productId];
      if (!start.configured) return;

      // Save the draft first (the stale-push bug fix), then promote,
      // and only advance local state when the server confirms.
      set((s) => ({ lifecycle: { ...s.lifecycle, [productId]: { target: "test", phase: "saving" } } }));
      const rSave = addReceipt(productId, "save_product", "Flushed draft before promote", {
        product_id: productId,
        if_revision: start.serverRevision,
      });
      await sleep(700);
      confirmReceipt(productId, rSave, undefined, { bumpVersion: false });

      set((s) => ({ lifecycle: { ...s.lifecycle, [productId]: { target: "test", phase: "promoting" } } }));
      const version = get().products[productId].draftVersion;
      const rPromote = addReceipt(productId, "promote", `Promote v${version} to Test`, {
        target: "test",
        version,
      });
      await sleep(900);

      set((s) => ({ lifecycle: { ...s.lifecycle, [productId]: { target: "test", phase: "confirming" } } }));
      await sleep(700);
      confirmReceipt(
        productId,
        rPromote,
        (p) => ({
          ...p,
          environments: {
            ...p.environments,
            test: {
              version,
              pushedAt: new Date().toISOString(),
              snapshot: structuredClone(p.config),
            },
          },
        }),
        { bumpVersion: false }
      );

      set((s) => ({
        lifecycle: { ...s.lifecycle, [productId]: { target: "test", phase: "done" } },
        previewRuntime: {
          ...s.previewRuntime,
          [productId]: {
            propagating: true,
            nonce: (s.previewRuntime[productId]?.nonce ?? 0) + 1,
          },
        },
      }));

      // Test-environment propagation: re-fetch over a window, not once.
      await sleep(2600);
      set((s) => ({
        previewRuntime: {
          ...s.previewRuntime,
          [productId]: { ...s.previewRuntime[productId], propagating: false },
        },
      }));
      await sleep(900);
      set((s) => ({ lifecycle: { ...s.lifecycle, [productId]: undefined } }));
    },

    submitForReview: async (productId) => {
      if (get().lifecycle[productId]) return;
      const p = get().products[productId];
      const plan = get().plan;
      if (p.environments.test.version !== p.draftVersion) return;
      if (!p.consumesSubscription && plan.subscriptionsUsed >= plan.subscriptionsTotal) {
        set({ upgradeOpen: true });
        return;
      }

      set((s) => ({ lifecycle: { ...s.lifecycle, [productId]: { target: "review", phase: "promoting" } } }));
      const version = p.draftVersion;
      const r = addReceipt(productId, "promote", `Promote v${version} to Review`, {
        target: "review",
        version,
      });
      await sleep(900);
      set((s) => ({ lifecycle: { ...s.lifecycle, [productId]: { target: "review", phase: "confirming" } } }));
      await sleep(700);
      confirmReceipt(
        productId,
        r,
        (next) => ({
          ...next,
          reviewStatus: "pending",
          consumesSubscription: true,
          environments: {
            ...next.environments,
            review: {
              version,
              pushedAt: new Date().toISOString(),
              snapshot: structuredClone(next.environments.test.snapshot ?? next.config),
            },
          },
        }),
        { bumpVersion: false }
      );
      set((s) => ({
        lifecycle: { ...s.lifecycle, [productId]: { target: "review", phase: "done" } },
        plan: p.consumesSubscription
          ? s.plan
          : { ...s.plan, subscriptionsUsed: s.plan.subscriptionsUsed + 1 },
      }));
      await sleep(1800);
      set((s) => ({ lifecycle: { ...s.lifecycle, [productId]: undefined } }));
    },

    simulateLprApproval: (productId) => {
      set((s) => updateProduct(s, productId, (p) => ({ ...p, reviewStatus: "approved" })));
    },

    // Stands in for the human pressing Publish in the k-ID dashboard. The
    // portal still never writes liveVersion from its own actions.
    simulateDashboardPublish: (productId) => {
      set((s) =>
        updateProduct(s, productId, (p) =>
          p.reviewStatus === "approved" && p.environments.review.version !== null
            ? { ...p, liveVersion: p.environments.review.version }
            : p
        )
      );
    },

    removeProduct: (productId) => {
      const { products, order } = get();
      const p = products[productId];
      // Subscription consumers are billing records; only drafts can go.
      if (!p || p.consumesSubscription || order.length <= 1) return;
      set((s) => {
        const nextOrder = s.order.filter((id) => id !== productId);
        const nextProducts = { ...s.products };
        delete nextProducts[productId];
        const idx = Math.max(0, s.order.indexOf(productId) - 1);
        const nextSelected =
          s.selectedId === productId ? nextOrder[Math.min(idx, nextOrder.length - 1)] : s.selectedId;
        return {
          products: nextProducts,
          order: nextOrder,
          selectedId: nextSelected,
          view: s.selectedId === productId ? "build" : s.view,
        };
      });
    },

    beginEdit: (productId) => {
      const p = get().products[productId];
      if (get().editing[productId]) return;
      set((s) => ({
        editing: {
          ...s.editing,
          [productId]: {
            draft: structuredClone(p.config),
            baseRevision: p.serverRevision,
            conflict: false,
            shakeNonce: 0,
          },
        },
      }));
    },

    updateEdit: (productId, fn) => {
      const e = get().editing[productId];
      if (!e) {
        get().beginEdit(productId);
      }
      set((s) => {
        const cur = s.editing[productId]!;
        return { editing: { ...s.editing, [productId]: { ...cur, draft: fn(cur.draft) } } };
      });
    },

    saveEdits: async (productId) => {
      const e = get().editing[productId];
      if (!e) return;
      const p = get().products[productId];

      if (p.serverRevision !== e.baseRevision) {
        // Conflict: never clobber. Surface "reload" instead.
        addReceipt(
          productId,
          "save_product",
          `Rejected: if_revision ${e.baseRevision} is stale (server at r${p.serverRevision})`,
          { if_revision: e.baseRevision, server_revision: p.serverRevision },
          { status: "error" }
        );
        set((s) => ({
          editing: {
            ...s.editing,
            [productId]: { ...s.editing[productId]!, conflict: true, shakeNonce: e.shakeNonce + 1 },
          },
        }));
        return;
      }

      const r = addReceipt(productId, "save_product", "Saved inspector edits", {
        if_revision: e.baseRevision,
        baseline: {
          audience: e.draft.baseline.audience,
          default_consent_age: e.draft.baseline.defaultConsentAge,
          age_assurance: e.draft.baseline.ageAssurance,
          ...(e.draft.baseline.ageAssurance === "verified"
            ? {
                assurance_method: e.draft.baseline.assuranceMethod,
                assurance_confidence: e.draft.baseline.assuranceConfidence,
              }
            : {}),
          consent_method: e.draft.baseline.consentMethod,
        },
        permissions: e.draft.permissions.map((x) => ({ key: x.key, min_age: x.minAge })),
        jurisdictions: e.draft.jurisdictions.map((j) => ({
          code: j.code,
          consent_age: j.consentAge,
          overrides: j.overrides.length,
        })),
      });
      await sleep(750);
      confirmReceipt(productId, r, (next) => ({ ...next, config: e.draft }));
      set((s) => ({ editing: { ...s.editing, [productId]: undefined } }));
    },

    discardEdits: (productId) => {
      set((s) => ({ editing: { ...s.editing, [productId]: undefined } }));
    },

    simulateDashboardEdit: (productId) => {
      set((s) =>
        updateProduct(s, productId, (p) => {
          const firstPerm = p.config.permissions[0];
          const config = firstPerm
            ? {
                ...p.config,
                permissions: p.config.permissions.map((x, i) =>
                  i === 0 ? { ...x, minAge: x.minAge >= 18 ? 13 : x.minAge + 1 } : x
                ),
              }
            : {
                ...p.config,
                baseline: {
                  ...p.config.baseline,
                  defaultConsentAge: p.config.baseline.defaultConsentAge === 13 ? 16 : 13,
                },
              };
          return {
            ...p,
            config,
            serverRevision: p.serverRevision + 1,
            draftVersion: p.draftVersion + 1,
          };
        })
      );
    },

    reloadFromServer: (productId) => {
      set((s) => ({ editing: { ...s.editing, [productId]: undefined } }));
    },

    acquireSubscription: () => {
      set((s) => ({
        plan: {
          tier: "concierge",
          subscriptionsTotal: s.plan.subscriptionsTotal + 1,
          subscriptionsUsed: s.plan.subscriptionsUsed,
        },
        upgradeOpen: false,
      }));
    },

    setPreviewParam: (productId, patch) => {
      set((s) => {
        const cur = s.previewParams[productId] ?? defaultPreviewParams(s.products[productId]);
        return { previewParams: { ...s.previewParams, [productId]: { ...cur, ...patch } } };
      });
    },
  };
});

export function usePreviewParams(productId: string) {
  return useStudio(
    useShallow((s) => {
      const p = s.products[productId];
      return s.previewParams[productId] ?? defaultPreviewParams(p);
    })
  );
}
