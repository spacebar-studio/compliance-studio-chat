import type {
  Product,
  ProductConfig,
  Baseline,
  Permission,
  JurisdictionConfig,
  AssuranceMethod,
  ConsentMethod,
  ChatMessage,
  ChatSession,
  Receipt,
} from "./types";
import { JURISDICTIONS, PERMISSION_LIBRARY } from "./jurisdictions";

let idCounter = 0;
export const uid = (prefix = "id") => `${prefix}_${Date.now().toString(36)}_${(idCounter++).toString(36)}`;

/** Deterministic per-product test key for the integration section. */
export function testKeyFor(productId: string): string {
  let h = 0;
  for (const ch of productId) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `pk_test_${h.toString(36).padStart(7, "0").slice(0, 7)}${productId.replace(/[^a-z0-9]/gi, "").slice(0, 5)}`;
}

export function permissionFromLibrary(key: string): Permission {
  const def = PERMISSION_LIBRARY[key];
  return {
    key,
    name: def.name,
    description: def.description,
    minAge: def.defaultAge,
    managedBy: def.managedBy,
    category: def.category,
    essential: false,
  };
}

export function jurisdictionFromLibrary(code: string, permissionKeys: string[]): JurisdictionConfig {
  const info = JURISDICTIONS[code];
  const overrides = permissionKeys
    .filter((k) => info.tightens[k] !== undefined)
    .map((k) => ({ permissionKey: k, minAge: info.tightens[k] }));
  return { code, consentAge: info.consentAge, overrides, note: info.note };
}

/**
 * Builds a believable assistant history for a seeded product from its own
 * config: an "Initial setup" session whose receipts mirror what sendBrief
 * would have written, plus optional later change-request sessions. Keeps
 * the returning-user demo honest — every receipt matches the config.
 */
function fabricateHistory(args: {
  config: ProductConfig;
  startedAt: string;
  initialMarkets: string[];
  later: { startedAt: string; userText: string; markets: string[] }[];
}): { receipts: Receipt[]; sessions: ChatSession[] } {
  const { config } = args;
  const receipts: Receipt[] = [];
  const sessions: ChatSession[] = [];
  let rev = 0;
  let t = 0;
  const tick = () => new Date((t += 60_000)).toISOString();

  const session = (
    title: string,
    startedAt: string,
    build: (
      push: (m: Omit<ChatMessage, "id">) => void,
      write: (tool: string, summary: string, payload: Record<string, unknown>) => void
    ) => void
  ) => {
    t = new Date(startedAt).getTime();
    const messages: ChatMessage[] = [];
    const push = (m: Omit<ChatMessage, "id">) => messages.push({ id: uid("msg"), ...m });
    const write = (tool: string, summary: string, payload: Record<string, unknown>) => {
      const r: Receipt = {
        id: uid("rcpt"),
        tool,
        summary,
        payload,
        status: "confirmed",
        revision: ++rev,
        at: tick(),
      };
      receipts.push(r);
      push({ role: "assistant", kind: "receipt", receiptId: r.id });
    };
    build(push, write);
    sessions.push({ id: uid("sess"), title, startedAt, messages });
  };

  const writeJurisdiction = (
    write: (tool: string, summary: string, payload: Record<string, unknown>) => void,
    code: string
  ) => {
    const j = config.jurisdictions.find((x) => x.code === code)!;
    const info = JURISDICTIONS[code];
    write(
      "save_jurisdiction",
      `${info.name}: consent at ${j.consentAge}${
        j.overrides.length
          ? `, ${j.overrides.length} override${j.overrides.length === 1 ? "" : "s"}`
          : ""
      }`,
      {
        jurisdiction: code,
        regulation: info.regulation,
        digital_consent_age: j.consentAge,
        overrides: j.overrides.map((o) => ({ permission: o.permissionKey, min_age: o.minAge })),
      }
    );
  };

  const audience = config.baseline.audience === "mixed" ? "mixed-audience" : config.baseline.audience;
  const nPerms = config.permissions.length;

  session("Initial setup", args.startedAt, (push, write) => {
    push({ role: "user", kind: "text", text: config.description });
    push({
      role: "assistant",
      kind: "text",
      text:
        `${config.name} reads as a ${audience} ${config.category.toLowerCase()} launching in ` +
        `${args.initialMarkets.map((c) => JURISDICTIONS[c].name).join(", ")}. I'll write the baseline, ` +
        `register ${nPerms} permission${nPerms === 1 ? "" : "s"}, and add overrides where a market ` +
        `is stricter. Each write lands below as a receipt you can inspect.`,
    });
    write("save_product", `Created ${config.name}`, {
      name: config.name,
      category: config.category,
      description: config.description,
    });
    write(
      "set_compliance_baseline",
      `${audience.charAt(0).toUpperCase() + audience.slice(1)} baseline, ${config.baseline.ageAssurance} age assurance`,
      {
        audience: config.baseline.audience,
        default_consent_age: config.baseline.defaultConsentAge,
        age_assurance: config.baseline.ageAssurance,
        ...(config.baseline.ageAssurance === "verified"
          ? {
              assurance_method: config.baseline.assuranceMethod,
              assurance_confidence: config.baseline.assuranceConfidence,
            }
          : {}),
        consent_method: config.baseline.consentMethod,
      }
    );
    write("save_permissions", `Registered ${nPerms} permission${nPerms === 1 ? "" : "s"}`, {
      permissions: config.permissions.map((x) => ({
        key: x.key,
        min_age: x.minAge,
        managed_by: x.managedBy,
      })),
    });
    if (config.dataNotices.length > 0) {
      write("save_data_notices", `Declared ${config.dataNotices.length} data element${config.dataNotices.length === 1 ? "" : "s"}`, {
        data_elements: config.dataNotices,
      });
    }
    for (const code of args.initialMarkets) writeJurisdiction(write, code);
    push({
      role: "assistant",
      kind: "summary",
      text:
        `The draft is ready: a ${audience} baseline, ${nPerms} registered permission${nPerms === 1 ? "" : "s"}, ` +
        `and per-market overrides grounded in neimo. This is a reviewed draft to inspect and edit, not legal advice.`,
    });
  });

  for (const l of args.later) {
    const names = l.markets.map((c) => JURISDICTIONS[c].name).join(", ");
    session(l.userText, l.startedAt, (push, write) => {
      push({ role: "user", kind: "text", text: l.userText });
      for (const code of l.markets) writeJurisdiction(write, code);
      push({
        role: "assistant",
        kind: "summary",
        text: `Done: ${names} added with neimo-grounded overrides. The draft moved on, so push to Test when you're ready and check the preview against your strictest market.`,
      });
    });
  }

  // Seeded threads are history; the product opens on a fresh session so
  // new requests never append to an archived conversation.
  sessions.push({ id: uid("sess"), title: "", startedAt: new Date().toISOString(), messages: [] });

  return { receipts, sessions };
}

function seedProduct(p: {
  id: string;
  name: string;
  category: string;
  description: string;
  audience: Product["config"]["baseline"]["audience"];
  consentAge: number;
  ageAssurance: "declared" | "verified";
  assuranceMethod?: AssuranceMethod;
  assuranceConfidence?: number;
  consentMethod?: ConsentMethod;
  appealMethods?: Baseline["appealMethods"];
  parentAssistance?: Baseline["parentAssistance"];
  minAgeMode?: Baseline["minAgeMode"];
  dataLiteMode?: boolean;
  engineBaseline?: Baseline["engineBaseline"];
  multiProductApproval?: boolean;
  dataNotices?: string[];
  permissionKeys: string[];
  markets: string[];
  draftVersion: number;
  serverRevision: number;
  testVersion?: number;
  reviewVersion?: number;
  reviewStatus?: Product["reviewStatus"];
  liveVersion?: number | null;
  consumesSubscription?: boolean;
  /** when set, fabricates assistant history starting at this ISO time */
  historyStart?: string;
  laterSessions?: { startedAt: string; userText: string; markets: string[] }[];
}): Product {
  const config = {
    name: p.name,
    category: p.category,
    description: p.description,
    baseline: {
      audience: p.audience,
      defaultConsentAge: p.consentAge,
      ageAssurance: p.ageAssurance,
      assuranceMethod: p.assuranceMethod ?? "facial-estimation",
      assuranceConfidence: p.assuranceConfidence ?? 85,
      consentMethod: p.consentMethod ?? "email-id",
      appealMethods: p.appealMethods ?? ["id-scan", "ta-consent"],
      parentAssistance: p.parentAssistance ?? ["email-ta", "qr-code"],
      minAgeMode: p.minAgeMode ?? "none",
      customMinAge: 13,
      dataLiteMode: p.dataLiteMode ?? false,
      engineBaseline: p.engineBaseline ?? "best-practice",
      multiProductApproval: p.multiProductApproval ?? false,
    },
    permissions: p.permissionKeys.map(permissionFromLibrary),
    jurisdictions: p.markets.map((m) => jurisdictionFromLibrary(m, p.permissionKeys)),
    dataNotices: p.dataNotices ?? ["username", "device-id", "gameplay-activity"],
  };
  const later = p.laterSessions ?? [];
  const laterMarkets = new Set(later.flatMap((l) => l.markets));
  const history = p.historyStart
    ? fabricateHistory({
        config,
        startedAt: p.historyStart,
        initialMarkets: p.markets.filter((m) => !laterMarkets.has(m)),
        later,
      })
    : { receipts: [], sessions: [] };
  return {
    id: p.id,
    config,
    draftVersion: p.draftVersion,
    serverRevision: p.serverRevision,
    environments: {
      test: p.testVersion
        ? { version: p.testVersion, pushedAt: "2026-06-08T16:42:00Z", snapshot: structuredClone(config) }
        : { version: null, pushedAt: null },
      review: p.reviewVersion
        ? { version: p.reviewVersion, pushedAt: "2026-06-09T11:05:00Z", snapshot: structuredClone(config) }
        : { version: null, pushedAt: null },
    },
    reviewStatus: p.reviewStatus ?? "none",
    liveVersion: p.liveVersion ?? null,
    consumesSubscription: p.consumesSubscription ?? false,
    receipts: history.receipts,
    sessions: history.sessions,
    configured: true,
  };
}

export function blankProduct(): Product {
  return {
    id: uid("prod"),
    config: {
      name: "New product",
      category: "",
      description: "",
      baseline: {
        audience: "mixed",
        defaultConsentAge: 13,
        ageAssurance: "declared",
        assuranceMethod: "facial-estimation",
        assuranceConfidence: 85,
        consentMethod: "email-id",
        appealMethods: ["id-scan", "ta-consent"],
        parentAssistance: ["email-ta", "qr-code"],
        minAgeMode: "none",
        customMinAge: 13,
        dataLiteMode: false,
        engineBaseline: "best-practice",
        multiProductApproval: false,
      },
      permissions: [],
      jurisdictions: [],
      dataNotices: [],
    },
    draftVersion: 0,
    serverRevision: 0,
    environments: { test: { version: null, pushedAt: null }, review: { version: null, pushedAt: null } },
    reviewStatus: "none",
    liveVersion: null,
    consumesSubscription: false,
    receipts: [],
    sessions: [],
    configured: false,
  };
}

export const SEED_PRODUCTS: Product[] = [
  seedProduct({
    id: "aniimo",
    name: "Aniimo",
    category: "Creature-collecting adventure",
    description:
      "A cozy creature-collecting game for kids and teens with chat, UGC sharing, and in-app purchases.",
    audience: "mixed",
    consentAge: 13,
    ageAssurance: "verified",
    permissionKeys: ["online-multiplayer", "chat", "ugc-sharing", "custom-avatar", "purchases", "friends"],
    dataNotices: ["username", "device-id", "gameplay-activity", "voice-recordings"],
    markets: ["GB", "BR", "AU"],
    draftVersion: 4,
    serverRevision: 9,
    testVersion: 4,
    historyStart: "2026-06-05T14:02:00Z",
    laterSessions: [
      {
        startedAt: "2026-06-08T16:20:00Z",
        userText: "Add Australia as a launch market",
        markets: ["AU"],
      },
    ],
  }),
  seedProduct({
    id: "skyforge",
    name: "Skyforge",
    category: "Teen shooter",
    description: "A team shooter for teens with paid loot boxes, launching in Brazil, the UK, and Australia.",
    audience: "teens",
    consentAge: 13,
    ageAssurance: "verified",
    permissionKeys: ["online-multiplayer", "chat", "loot-boxes", "leaderboards", "purchases"],
    dataNotices: ["username", "device-id", "gameplay-activity", "voice-recordings"],
    markets: ["BR", "GB", "AU"],
    draftVersion: 2,
    serverRevision: 5,
    historyStart: "2026-06-09T10:15:00Z",
  }),
  seedProduct({
    id: "pixie",
    name: "Pixie",
    category: "Creative app for kids",
    description: "A drawing and animation studio for children under 13 with moderated sharing.",
    audience: "children",
    consentAge: 13,
    ageAssurance: "verified",
    assuranceMethod: "id-document",
    consentMethod: "email-id",
    permissionKeys: ["ugc-sharing", "custom-avatar", "purchases"],
    dataNotices: ["username", "photos-videos", "device-id"],
    dataLiteMode: true,
    markets: ["US", "CA", "GB"],
    draftVersion: 6,
    serverRevision: 14,
    testVersion: 6,
    reviewVersion: 6,
    reviewStatus: "pending",
    consumesSubscription: true,
    historyStart: "2026-06-03T09:30:00Z",
  }),
  seedProduct({
    id: "cartly",
    name: "Cartly",
    category: "Social shopping",
    description: "Social shopping with friend feeds and targeted offers for a general audience.",
    audience: "mixed",
    consentAge: 13,
    ageAssurance: "declared",
    consentMethod: "email-only",
    permissionKeys: ["friends", "targeted-ads", "purchases", "public-profile"],
    dataNotices: ["username", "email", "device-id", "payment-info"],
    engineBaseline: "regulator-guidance",
    markets: ["US", "GB", "DE"],
    draftVersion: 11,
    serverRevision: 31,
    testVersion: 11,
    reviewVersion: 11,
    reviewStatus: "approved",
    liveVersion: 11,
    consumesSubscription: true,
    historyStart: "2026-05-28T11:00:00Z",
    laterSessions: [
      {
        startedAt: "2026-06-02T15:40:00Z",
        userText: "Add Germany as a launch market",
        markets: ["DE"],
      },
    ],
  }),
];

export const SAMPLE_PROMPTS = [
  "Starhaven is a space-trading game for teens with voice chat and paid loot boxes. We launch in the UK, Germany, and Brazil first.",
  "Doodlebug is a drawing app for kids under 13 with moderated sharing, launching in the US and Canada.",
  "Wavelength is a music social app for teens and adults with chat, friend feeds, and targeted ads, launching in the UK and Australia.",
];
