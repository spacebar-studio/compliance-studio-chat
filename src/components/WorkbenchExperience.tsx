import { useEffect, useRef, useState } from "react";
import { ArrowUp, CaretRight, DeviceMobile, DeviceTablet, Monitor } from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";
import { useStudio, usePreviewParams } from "../store";
import type { ChatMessage, ProductConfig } from "../data/types";
import {
  DATA_ELEMENTS,
  JURISDICTIONS,
  PERMISSION_CATEGORIES,
  PERMISSION_LIBRARY,
} from "../data/jurisdictions";
import { SAMPLE_PROMPTS, permissionFromLibrary, jurisdictionFromLibrary, testKeyFor } from "../data/seeds";
import { stageLabel } from "./Sidebar";
import { ReceiptCard } from "./ReceiptCard";
import { SessionHistory } from "./SessionHistory";
import { AgeGateWidget, ParentApprovalScreen, VerifyScreen } from "./PreviewPane";
import { Badge, Button, Field, Select, Tooltip } from "./primitives";
import { Digits, Shimmer, SlidingTabs, SuccessCheck, TextSwap } from "../lib/transitions";

/**
 * Exploration v2 — "Workbench". One enclosure, two halves: a slim chat
 * dock on the left, and a wide canvas on the right that flips between
 * Build (the playground), Configure (what you've built), and Preview
 * (the end-user surfaces at real device sizes).
 */

type Tab = "build" | "configure" | "preview";

/* ---------------------------------------------------------------- */
/* Chat dock                                                         */
/* ---------------------------------------------------------------- */

function DockMessage({ msg, productId }: { msg: ChatMessage; productId: string }) {
  const receipt = useStudio((s) =>
    msg.receiptId ? s.products[productId].receipts.find((r) => r.id === msg.receiptId) : undefined
  );
  if (msg.role === "user") {
    return (
      <div className="rise-in flex justify-end">
        <p className="max-w-[85%] rounded-panel rounded-br-[4px] bg-surface-2/70 px-3 py-2 text-[12.5px] leading-relaxed">
          {msg.text}
        </p>
      </div>
    );
  }
  if (msg.kind === "thinking") {
    return <Shimmer text={`${msg.text}…`} className="text-[12px]" />;
  }
  if (msg.kind === "receipt" && receipt) return <ReceiptCard receipt={receipt} />;
  return <p className="rise-in text-[12.5px] leading-relaxed text-ink/90">{msg.text}</p>;
}

export function ChatDock({ productId }: { productId: string }) {
  const sessions = useStudio((s) => s.products[productId].sessions);
  const configured = useStudio((s) => s.products[productId].configured);
  const busy = useStudio((s) => !!s.assistantBusy[productId]);
  const sendBrief = useStudio((s) => s.sendBrief);
  const [text, setText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const current = sessions[sessions.length - 1];
  const messages = current?.messages ?? [];

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, productId]);

  const send = () => {
    const t = text.trim();
    if (!t || busy) return;
    setText("");
    sendBrief(productId, t);
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div ref={scrollRef} className="pane-scroll flex-1 overflow-y-auto px-4 py-4">
        <div className="flex flex-col gap-3.5">
          <SessionHistory
            productId={productId}
            compact
            renderMessage={(m) => <DockMessage msg={m} productId={productId} />}
          />
          {messages.length === 0 ? (
            !configured ? (
              <div className="flex flex-col gap-2">
                <p className="text-[12.5px] leading-relaxed text-muted">
                  Describe the product and the assistant drafts the whole setup into the
                  playground. Try one:
                </p>
                {SAMPLE_PROMPTS.map((s) => (
                  <button
                    key={s}
                    onClick={() => sendBrief(productId, s)}
                    className="pressable rounded-panel border border-line bg-bg px-3 py-2.5 text-left text-[12px] leading-relaxed text-ink/85 transition-colors duration-150 hover:border-primary/40"
                  >
                    {s}
                  </button>
                ))}
              </div>
            ) : (
              <p className="rounded-panel border border-line bg-surface/60 px-3 py-2.5 text-[12px] leading-relaxed text-muted">
                Ask for changes here — "add Japan", "raise chat to 16" — or build directly in the
                playground. Both write the same receipts.
              </p>
            )
          ) : (
            messages.map((m) => <DockMessage key={m.id} msg={m} productId={productId} />)
          )}
        </div>
      </div>
      <div className="shrink-0 border-t border-line px-3 py-3">
        <div className="flex items-end gap-1.5 rounded-panel border border-line bg-bg p-1.5 transition-[border-color,box-shadow] duration-150 focus-within:border-primary focus-within:shadow-[0_0_0_1px_rgb(124_92_252_/_0.35)]">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            rows={1}
            disabled={busy}
            placeholder={busy ? "Writing…" : "Describe a change…"}
            aria-label="Message the Studio Assistant"
            className="max-h-24 flex-1 resize-none bg-transparent px-1.5 py-1 text-[12.5px] leading-relaxed outline-none placeholder:text-faint disabled:text-faint"
          />
          <button
            onClick={send}
            disabled={!text.trim() || busy}
            aria-label="Send message"
            className="pressable flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] bg-primary text-primary-ink transition-colors duration-150 hover:bg-primary-strong disabled:bg-surface-2 disabled:text-faint"
          >
            <ArrowUp size={13} weight="bold" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Build — the playground                                            */
/* ---------------------------------------------------------------- */

function Card({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <section className="rounded-panel border border-line bg-surface/40 p-5">
      <h3 className="text-[13.5px] font-[650]">{title}</h3>
      <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{desc}</p>
      <div className="mt-4">{children}</div>
    </section>
  );
}

const AGE_OPTIONS = [6, 8, 10, 12, 13, 14, 16, 18, 19, 21];

export function BuildTab({ productId }: { productId: string }) {
  const p = useStudio((s) => s.products[productId]);
  const editing = useStudio((s) => s.editing[productId]);
  const updateEdit = useStudio((s) => s.updateEdit);
  const cfg: ProductConfig = editing?.draft ?? p.config;
  const mutate = (fn: (d: ProductConfig) => ProductConfig) => updateEdit(productId, fn);

  if (!p.configured) {
    return (
      <div className="flex h-full items-center justify-center px-8">
        <div className="max-w-[42ch] text-center">
          <p className="text-[15px] font-[650]">The playground is empty.</p>
          <p className="mt-2 text-[13px] leading-relaxed text-muted">
            Describe your product in the chat and every block here — baseline, permissions,
            markets, notices — fills in, ready to adjust by hand.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="pane-scroll h-full overflow-y-auto px-6 py-6">
      <div className="mx-auto grid max-w-[980px] gap-4 lg:grid-cols-2">
        <Card title="Audience & age assurance" desc="The global floor every market starts from.">
          <div className="flex flex-wrap items-end gap-4">
            <Field label="Audience" htmlFor="wb-audience">
              <Select
                id="wb-audience"
                value={cfg.baseline.audience}
                onChange={(e) =>
                  mutate((d) => ({
                    ...d,
                    baseline: { ...d.baseline, audience: e.target.value as ProductConfig["baseline"]["audience"] },
                  }))
                }
                className="w-36"
              >
                <option value="children">Children</option>
                <option value="teens">Teens</option>
                <option value="mixed">Mixed audience</option>
                <option value="adults">Adults</option>
              </Select>
            </Field>
            <Field label="Consent age" htmlFor="wb-consent">
              <Select
                id="wb-consent"
                value={cfg.baseline.defaultConsentAge}
                onChange={(e) =>
                  mutate((d) => ({
                    ...d,
                    baseline: { ...d.baseline, defaultConsentAge: Number(e.target.value) },
                  }))
                }
                className="w-24"
              >
                {AGE_OPTIONS.map((a) => (
                  <option key={a} value={a}>
                    {a}+
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Age assurance">
              <SlidingTabs
                size="sm"
                label="Age assurance"
                options={[
                  { value: "declared", label: "Declared" },
                  { value: "verified", label: "Verified" },
                ]}
                value={cfg.baseline.ageAssurance}
                onChange={(v) => mutate((d) => ({ ...d, baseline: { ...d.baseline, ageAssurance: v } }))}
              />
            </Field>
          </div>
          {cfg.baseline.ageAssurance === "verified" ? (
            <div className="rise-in mt-4 flex flex-wrap items-end gap-4">
              <Field label="Method">
                <SlidingTabs
                  size="sm"
                  label="Verification method"
                  options={[
                    { value: "facial-estimation", label: "Face scan" },
                    { value: "id-document", label: "ID scan" },
                  ]}
                  value={cfg.baseline.assuranceMethod}
                  onChange={(v) =>
                    mutate((d) => ({ ...d, baseline: { ...d.baseline, assuranceMethod: v } }))
                  }
                />
              </Field>
              {cfg.baseline.assuranceMethod === "facial-estimation" ? (
                <Field label={`Confidence · ${cfg.baseline.assuranceConfidence}%`} htmlFor="wb-conf" className="w-40">
                  <input
                    id="wb-conf"
                    type="range"
                    min={75}
                    max={99}
                    value={cfg.baseline.assuranceConfidence}
                    onChange={(e) =>
                      mutate((d) => ({
                        ...d,
                        baseline: { ...d.baseline, assuranceConfidence: Number(e.target.value) },
                      }))
                    }
                    className="cs-range mb-2"
                    style={{
                      "--range-fill": `${((cfg.baseline.assuranceConfidence - 75) / 24) * 100}%`,
                    } as React.CSSProperties}
                  />
                </Field>
              ) : null}
              <Field label="Guardian consent" htmlFor="wb-consent-m">
                <Select
                  id="wb-consent-m"
                  value={cfg.baseline.consentMethod}
                  onChange={(e) =>
                    mutate((d) => ({
                      ...d,
                      baseline: { ...d.baseline, consentMethod: e.target.value as ProductConfig["baseline"]["consentMethod"] },
                    }))
                  }
                  className="w-36"
                >
                  <option value="email-id">Email + ID</option>
                  <option value="credit-card">Card check</option>
                  <option value="email-only">Email only</option>
                </Select>
              </Field>
            </div>
          ) : null}
        </Card>

        <Card title="Launch markets" desc="Toggle a market on and neimo's rules come with it.">
          <div className="grid grid-cols-2 gap-2">
            {Object.values(JURISDICTIONS).map((info) => {
              const on = cfg.jurisdictions.some((j) => j.code === info.code);
              return (
                <button
                  key={info.code}
                  onClick={() =>
                    mutate((d) => ({
                      ...d,
                      jurisdictions: on
                        ? d.jurisdictions.filter((j) => j.code !== info.code)
                        : [
                            ...d.jurisdictions,
                            jurisdictionFromLibrary(info.code, d.permissions.map((x) => x.key)),
                          ],
                    }))
                  }
                  aria-pressed={on}
                  className={`pressable flex items-center gap-2.5 rounded-[10px] border px-3 py-2.5 text-left transition-colors duration-150 ${
                    on
                      ? "border-primary/50 bg-primary-soft/70"
                      : "border-line hover:border-line-strong"
                  }`}
                >
                  <span className="text-[15px]">{info.flag}</span>
                  <span className="min-w-0">
                    <span className={`block truncate text-[12.5px] font-[600] ${on ? "text-ink" : "text-muted"}`}>
                      {info.name}
                    </span>
                    <span className={`block text-[10.5px] ${on ? "text-primary-strong" : "text-faint"}`}>
                      {info.regulation} · {info.consentAge}+
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </Card>

        <Card
          title="Permissions"
          desc="The catalog, by category. Check what the product really has; tune ages inline."
        >
          <div className="flex flex-col gap-4">
            {PERMISSION_CATEGORIES.map((cat) => (
              <div key={cat}>
                <p className="mb-1.5 text-[11px] font-[600] text-faint">{cat}</p>
                <div className="flex flex-col">
                  {Object.entries(PERMISSION_LIBRARY)
                    .filter(([, def]) => def.category === cat)
                    .map(([key, def]) => {
                      const perm = cfg.permissions.find((x) => x.key === key);
                      return (
                        <div
                          key={key}
                          className="flex items-center gap-3 border-b border-line/60 py-2 last:border-b-0"
                        >
                          <button
                            role="checkbox"
                            aria-checked={!!perm}
                            aria-label={def.name}
                            onClick={() =>
                              mutate((d) => ({
                                ...d,
                                permissions: perm
                                  ? d.permissions.filter((x) => x.key !== key)
                                  : [...d.permissions, permissionFromLibrary(key)],
                              }))
                            }
                            className={`pressable flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-[5px] border transition-colors duration-150 ${
                              perm ? "border-primary bg-primary text-white" : "border-line-strong"
                            }`}
                          >
                            {perm ? <SuccessCheck show size={11} /> : null}
                          </button>
                          <div className="min-w-0 flex-1">
                            <p className={`truncate text-[12.5px] font-[550] ${perm ? "text-ink" : "text-muted"}`}>
                              {def.name}
                            </p>
                            <p className="truncate text-[11px] text-faint">{def.description}</p>
                          </div>
                          {perm ? (
                            <Select
                              aria-label={`${def.name} minimum age`}
                              value={perm.minAge}
                              onChange={(e) =>
                                mutate((d) => ({
                                  ...d,
                                  permissions: d.permissions.map((x) =>
                                    x.key === key ? { ...x, minAge: Number(e.target.value) } : x
                                  ),
                                }))
                              }
                              className="w-20"
                            >
                              {AGE_OPTIONS.map((a) => (
                                <option key={a} value={a}>
                                  {a}+
                                </option>
                              ))}
                            </Select>
                          ) : null}
                        </div>
                      );
                    })}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="flex flex-col gap-4">
          <Card title="Data notices" desc="Everything the product collects, disclosed to trusted adults.">
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(DATA_ELEMENTS).map(([value, label]) => {
                const on = cfg.dataNotices.includes(value);
                return (
                  <button
                    key={value}
                    onClick={() =>
                      mutate((d) => ({
                        ...d,
                        dataNotices: on
                          ? d.dataNotices.filter((x) => x !== value)
                          : [...d.dataNotices, value],
                      }))
                    }
                    aria-pressed={on}
                    className={`pressable rounded-full border px-3 py-1.5 text-[12px] font-[550] transition-colors duration-150 ${
                      on
                        ? "border-primary/50 bg-primary-soft text-primary-strong"
                        : "border-line text-muted hover:border-line-strong hover:text-ink"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </Card>

          <Card title="Access & engine" desc="Who can enter, and how strictly the engine resolves each market.">
            <div className="flex flex-wrap items-end gap-4">
              <Field label="Minimum age" htmlFor="wb-minage">
                <Select
                  id="wb-minage"
                  value={cfg.baseline.minAgeMode}
                  onChange={(e) =>
                    mutate((d) => ({
                      ...d,
                      baseline: { ...d.baseline, minAgeMode: e.target.value as ProductConfig["baseline"]["minAgeMode"] },
                    }))
                  }
                  className="w-44"
                >
                  <option value="none">None (all ages)</option>
                  <option value="civil">Civil age</option>
                  <option value="digital-consent">Digital consent age</option>
                  <option value="custom">Custom</option>
                </Select>
              </Field>
              <Field label="Engine baseline">
                <SlidingTabs
                  size="sm"
                  label="Engine baseline"
                  options={[
                    { value: "best-practice", label: "Best practice" },
                    { value: "regulator-guidance", label: "Regulator" },
                  ]}
                  value={cfg.baseline.engineBaseline}
                  onChange={(v) =>
                    mutate((d) => ({ ...d, baseline: { ...d.baseline, engineBaseline: v } }))
                  }
                />
              </Field>
            </div>
            <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-[12.5px]">
              <button
                role="switch"
                aria-checked={cfg.baseline.dataLiteMode}
                aria-label="Data Lite mode"
                onClick={() =>
                  mutate((d) => ({ ...d, baseline: { ...d.baseline, dataLiteMode: !d.baseline.dataLiteMode } }))
                }
                className={`relative h-5 w-9 shrink-0 rounded-full transition-colors duration-150 ${
                  cfg.baseline.dataLiteMode ? "bg-primary" : "bg-surface-2"
                }`}
              >
                <span
                  className={`absolute top-[3px] h-3.5 w-3.5 rounded-full bg-white transition-transform duration-150 motion-reduce:transition-none ${
                    cfg.baseline.dataLiteMode ? "translate-x-[18px]" : "translate-x-[3px]"
                  }`}
                  style={{ left: 0 }}
                />
              </button>
              Data Lite mode — let players in while consent is pending
            </label>
          </Card>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Configure — what you've built                                     */
/* ---------------------------------------------------------------- */

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-line/60 py-2.5 last:border-b-0">
      <dt className="shrink-0 text-[12px] text-muted">{label}</dt>
      <dd className="min-w-0 text-right text-[12.5px] text-ink/90">{children}</dd>
    </div>
  );
}

export function ConfigureTab({ productId }: { productId: string }) {
  const p = useStudio((s) => s.products[productId]);
  const cfg = p.config;
  const b = cfg.baseline;

  if (!p.configured) {
    return (
      <div className="flex h-full items-center justify-center px-8">
        <p className="max-w-[40ch] text-center text-[13px] leading-relaxed text-muted">
          Nothing configured yet. Build in the playground or describe the product in chat, and
          this becomes the readable system of record.
        </p>
      </div>
    );
  }

  const assurance =
    b.ageAssurance === "verified"
      ? b.assuranceMethod === "facial-estimation"
        ? `Verified · face scan at ${b.assuranceConfidence}%`
        : "Verified · ID scan"
      : "Self-declared";

  return (
    <div className="pane-scroll h-full overflow-y-auto px-6 py-6">
      <div className="mx-auto grid max-w-[980px] gap-4 lg:grid-cols-2">
        <section className="rounded-panel border border-line bg-surface/40 p-5">
          <h3 className="text-[13.5px] font-[650]">Information</h3>
          <dl className="mt-3">
            <Row label="Product">{cfg.name}</Row>
            <Row label="Category">{cfg.category}</Row>
            <Row label="Audience">
              {b.audience === "mixed" ? "Mixed audience" : b.audience.charAt(0).toUpperCase() + b.audience.slice(1)}
            </Row>
            <Row label="Test key">
              <code className="font-mono text-[11.5px]">{testKeyFor(p.id)}</code>
            </Row>
          </dl>
        </section>

        <section className="rounded-panel border border-line bg-surface/40 p-5">
          <h3 className="text-[13.5px] font-[650]">Verification & assurance</h3>
          <dl className="mt-3">
            <Row label="Age assurance">{assurance}</Row>
            <Row label="Guardian consent">
              {b.consentMethod === "email-id" ? "Email + ID check" : b.consentMethod === "credit-card" ? "Card check" : "Email only"}
            </Row>
            <Row label="Age appeal">
              {b.appealMethods
                .map((m) =>
                  m === "credit-card" ? "card" : m === "id-scan" ? "ID scan" : m === "ssn-us" ? "SSN (US)" : "TA consent"
                )
                .join(" · ")}
            </Row>
            <Row label="Parent assistance">
              {b.parentAssistance
                .map((m) => (m === "email-ta" ? "email" : m === "qr-code" ? "QR" : "OTP"))
                .join(" · ")}
            </Row>
          </dl>
        </section>

        <section className="rounded-panel border border-line bg-surface/40 p-5">
          <h3 className="text-[13.5px] font-[650]">Access & engine</h3>
          <dl className="mt-3">
            <Row label="Minimum age">
              {b.minAgeMode === "none"
                ? "None — all ages enter"
                : b.minAgeMode === "civil"
                  ? "Civil age of majority"
                  : b.minAgeMode === "digital-consent"
                    ? "Digital consent age"
                    : `Custom · ${b.customMinAge}+`}
            </Row>
            <Row label="Data Lite mode">{b.dataLiteMode ? "On" : "Off"}</Row>
            <Row label="Engine baseline">
              {b.engineBaseline === "best-practice" ? "Best practice (most conservative)" : "Regulator issued guidance"}
            </Row>
            <Row label="Multi-product approval">{b.multiProductApproval ? "Enabled" : "Off"}</Row>
            <Row label="Data notices">
              {cfg.dataNotices.map((dn) => DATA_ELEMENTS[dn] ?? dn).join(", ") || "None declared"}
            </Row>
          </dl>
        </section>

        <section className="rounded-panel border border-line bg-surface/40 p-5">
          <h3 className="text-[13.5px] font-[650]">Markets</h3>
          <dl className="mt-3">
            {cfg.jurisdictions.map((j) => {
              const info = JURISDICTIONS[j.code];
              return (
                <Row key={j.code} label={`${info.flag} ${info.name}`}>
                  consent {j.consentAge}+
                  {j.overrides.length > 0 ? ` · ${j.overrides.length} override${j.overrides.length === 1 ? "" : "s"}` : ""}
                  <span className="text-faint"> · {info.regulation}</span>
                </Row>
              );
            })}
          </dl>
        </section>

        <section className="rounded-panel border border-line bg-surface/40 p-5 lg:col-span-2">
          <h3 className="text-[13.5px] font-[650]">Registered permissions</h3>
          <div className="mt-3 grid gap-x-8 sm:grid-cols-2">
            {cfg.permissions.map((perm) => (
              <div key={perm.key} className="flex items-center justify-between gap-3 border-b border-line/60 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] font-[550]">
                    {perm.name}
                    {perm.essential ? <Badge tone="accent" className="ml-2">Essential</Badge> : null}
                  </p>
                  <p className="truncate text-[11px] text-faint">{perm.category}</p>
                </div>
                <code className="shrink-0 font-mono text-[11.5px] text-muted">
                  {perm.minAge}+ · {perm.managedBy}
                </code>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Preview — real device sizes                                       */
/* ---------------------------------------------------------------- */

type Device = "mobile" | "tablet" | "desktop";
const WB_DEVICES: Record<Device, { w: number; h: number; bezel: string; screen: string; label: string; icon: Icon }> = {
  mobile: { w: 330, h: 660, bezel: "rounded-[48px] border-[10px]", screen: "rounded-[38px]", label: "Mobile", icon: DeviceMobile },
  tablet: { w: 560, h: 720, bezel: "rounded-[34px] border-[11px]", screen: "rounded-[23px]", label: "Tablet", icon: DeviceTablet },
  desktop: { w: 880, h: 600, bezel: "rounded-[16px] border-[6px]", screen: "rounded-[10px]", label: "Desktop", icon: Monitor },
};

export function PreviewTab({ productId }: { productId: string }) {
  const p = useStudio((s) => s.products[productId]);
  const params = usePreviewParams(productId);
  const setPreviewParam = useStudio((s) => s.setPreviewParam);
  const [device, setDevice] = useState<Device>("mobile");
  const [screen, setScreen] = useState<"gate" | "parent" | "verify">("gate");
  const d = WB_DEVICES[device];

  const snapshot = p.environments.test.snapshot;
  const cfg = snapshot ?? p.config;
  const marketCodes = cfg.jurisdictions.map((j) => j.code);
  const jur = marketCodes.includes(params.jurisdiction) ? params.jurisdiction : (marketCodes[0] ?? "GB");

  if (!p.configured) {
    return (
      <div className="flex h-full items-center justify-center px-8">
        <p className="max-w-[40ch] text-center text-[13px] leading-relaxed text-muted">
          Configure the product first; the real end-user surfaces render here at device size.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-3">
        <div className="flex items-center gap-3">
          <SlidingTabs
            size="sm"
            label="Previewed screen"
            options={[
              { value: "gate", label: "Age gate" },
              { value: "parent", label: "Parent" },
              { value: "verify", label: "Verification" },
            ]}
            value={screen}
            onChange={setScreen}
          />
          {!snapshot ? (
            <Badge tone="accent">Draft — not in Test yet</Badge>
          ) : (
            <Badge tone="primary">Test v{p.environments.test.version}</Badge>
          )}
        </div>
        <div className="flex items-center gap-3">
          <Select
            aria-label="Jurisdiction"
            value={jur}
            onChange={(e) => setPreviewParam(productId, { jurisdiction: e.target.value })}
            className="w-44"
          >
            {marketCodes.map((code) => (
              <option key={code} value={code}>
                {JURISDICTIONS[code].flag} {JURISDICTIONS[code].name}
              </option>
            ))}
          </Select>
          <input
            type="number"
            min={4}
            max={25}
            value={params.testAge}
            onChange={(e) =>
              setPreviewParam(productId, { testAge: Math.max(4, Math.min(25, Number(e.target.value) || 4)) })
            }
            aria-label="Test age"
            className="h-8.5 w-16 rounded-ctl border border-line bg-bg px-2.5 text-[13px] hover:border-line-strong focus:border-primary"
          />
          <div role="group" aria-label="Preview device" className="flex items-center gap-0.5 rounded-[10px] border border-line bg-bg p-1">
            {(Object.keys(WB_DEVICES) as Device[]).map((key) => {
              const dev = WB_DEVICES[key];
              const DevIcon = dev.icon;
              const active = device === key;
              return (
                <Tooltip key={key} tip={dev.label}>
                  <button
                    onClick={() => setDevice(key)}
                    aria-pressed={active}
                    aria-label={dev.label}
                    className={`pressable flex h-7 w-8 items-center justify-center rounded-[7px] transition-colors duration-150 ${
                      active ? "bg-surface-2 text-ink" : "text-faint hover:text-muted"
                    }`}
                  >
                    <DevIcon size={15} weight={active ? "fill" : "regular"} />
                  </button>
                </Tooltip>
              );
            })}
          </div>
        </div>
      </div>

      <div className="pane-scroll flex flex-1 items-center justify-center overflow-auto p-8">
        <div
          className={`border-black bg-black ring-1 ring-line-strong shadow-[0_32px_64px_-24px_rgb(0_0_0_/_0.8)] transition-[width,height,border-radius] duration-300 ease-[cubic-bezier(0.77,0,0.175,1)] motion-reduce:transition-none ${d.bezel}`}
          style={{ width: d.w, height: d.h }}
        >
          <div className={`h-full w-full overflow-hidden bg-surface ${d.screen}`}>
            {device === "desktop" ? (
              <div className="flex h-7 items-center gap-2 border-b border-line bg-surface-2/60 px-3">
                <span className="flex gap-1.5" aria-hidden>
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="h-2 w-2 rounded-full bg-line-strong" />
                  ))}
                </span>
                <span className="mx-auto flex-1 truncate rounded-[5px] bg-bg/70 px-2.5 py-0.5 text-center font-mono text-[9px] text-faint">
                  {cfg.name.toLowerCase().replace(/[^a-z0-9]+/g, "")}.app/age-check
                </span>
              </div>
            ) : null}
            <div className={device === "desktop" ? "flex h-[calc(100%-28px)] items-center justify-center bg-bg/70 px-8 py-6" : "h-full"}>
              <div
                key={`${screen}-${jur}-${device}`}
                className={`swap-in ${
                  device === "desktop"
                    ? "h-full w-full max-w-[320px] overflow-hidden rounded-[16px] border border-line bg-surface shadow-[0_16px_40px_-16px_rgb(0_0_0_/_0.7)]"
                    : device === "tablet"
                      ? "mx-auto h-full w-full max-w-[400px]"
                      : "h-full"
                }`}
              >
                {screen === "gate" ? (
                  <AgeGateWidget config={cfg} jurisdictionCode={jur} testAge={params.testAge} />
                ) : screen === "parent" ? (
                  <ParentApprovalScreen config={cfg} jurisdictionCode={jur} testAge={params.testAge} />
                ) : (
                  <VerifyScreen config={cfg} />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* The workbench shell                                               */
/* ---------------------------------------------------------------- */

export function WorkbenchExperience() {
  const productId = useStudio((s) => s.selectedId);
  const p = useStudio((s) => s.products[s.selectedId]);
  const order = useStudio((s) => s.order);
  const products = useStudio((s) => s.products);
  const select = useStudio((s) => s.select);
  const newProduct = useStudio((s) => s.newProduct);
  const editing = useStudio((s) => s.editing[s.selectedId]);
  const saveEdits = useStudio((s) => s.saveEdits);
  const discardEdits = useStudio((s) => s.discardEdits);
  const run = useStudio((s) => s.lifecycle[s.selectedId]);
  const pushToTest = useStudio((s) => s.pushToTest);
  const submitForReview = useStudio((s) => s.submitForReview);
  const simulateLprApproval = useStudio((s) => s.simulateLprApproval);
  const simulateDashboardPublish = useStudio((s) => s.simulateDashboardPublish);
  const [tab, setTab] = useState<Tab>("build");
  const [saving, setSaving] = useState(false);

  const isDirty = editing !== undefined && JSON.stringify(editing.draft) !== JSON.stringify(p.config);
  const stage = stageLabel(p);
  const testSynced = p.environments.test.version === p.draftVersion;

  const statusText = run
    ? run.phase === "saving"
      ? "Saving draft"
      : run.phase === "promoting"
        ? `Promoting to ${run.target === "test" ? "Test" : "Review"}`
        : run.phase === "confirming"
          ? "Waiting for Compliance Studio"
          : "Confirmed"
    : "";

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col p-3">
      <div className="flex min-h-0 flex-1 overflow-hidden rounded-[16px] border border-line bg-surface/30 shadow-[0_24px_64px_-32px_rgb(0_0_0_/_0.8)]">
        {/* Chat dock */}
        <div className="flex w-[330px] shrink-0 flex-col border-r border-line bg-surface/50">
          <div className="flex h-12 shrink-0 items-center gap-2 border-b border-line px-3.5">
            <Select
              aria-label="Product"
              value={productId}
              onChange={(e) => select(e.target.value)}
              className="min-w-0 flex-1"
            >
              {order.map((id) => (
                <option key={id} value={id}>
                  {products[id].config.name}
                </option>
              ))}
            </Select>
            <Tooltip tip="New product">
              <button
                onClick={newProduct}
                aria-label="New product"
                className="pressable flex h-8 w-8 shrink-0 items-center justify-center rounded-ctl border border-line text-muted hover:bg-surface-2 hover:text-ink"
              >
                +
              </button>
            </Tooltip>
          </div>
          <ChatDock productId={productId} />
        </div>

        {/* Workspace */}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-line px-4">
            <SlidingTabs
              label="Workbench tab"
              options={[
                { value: "build", label: "Build" },
                { value: "configure", label: "Configure" },
                { value: "preview", label: "Preview" },
              ]}
              value={tab}
              onChange={setTab}
            />
            <div className="flex min-w-0 items-center gap-3">
              <span className={`hidden items-center gap-1.5 text-[11.5px] font-[550] md:flex ${stage.className}`}>
                <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${stage.dot}`} />
                {stage.text}
                <span className="font-mono text-[11px] text-faint">
                  <Digits value={`v${p.draftVersion}`} />
                </span>
              </span>
              <span className="flex items-center gap-1.5 text-[12px] text-muted" role="status">
                <SuccessCheck show={run?.phase === "done"} size={13} className="text-success" />
                <TextSwap text={statusText} />
              </span>
              {p.configured && !run ? (
                !testSynced ? (
                  <Button variant="primary" size="sm" onClick={() => pushToTest(productId)}>
                    Push to Test
                  </Button>
                ) : p.reviewStatus === "none" ? (
                  <Button variant="secondary" size="sm" onClick={() => submitForReview(productId)}>
                    Submit for Review
                  </Button>
                ) : p.reviewStatus === "pending" ? (
                  <button
                    onClick={() => simulateLprApproval(productId)}
                    className="pressable rounded-[6px] px-1.5 py-0.5 text-[11px] font-[550] text-muted underline decoration-line underline-offset-2 hover:text-ink"
                  >
                    Simulate approval (demo)
                  </button>
                ) : p.liveVersion === null ? (
                  <button
                    onClick={() => simulateDashboardPublish(productId)}
                    className="pressable rounded-[6px] px-1.5 py-0.5 text-[11px] font-[550] text-muted underline decoration-line underline-offset-2 hover:text-ink"
                  >
                    Simulate publish (demo)
                  </button>
                ) : null
              ) : null}
            </div>
          </div>

          <div className="relative min-h-0 flex-1">
            <div key={tab} className="swap-in h-full">
              {tab === "build" ? (
                <BuildTab productId={productId} />
              ) : tab === "configure" ? (
                <ConfigureTab productId={productId} />
              ) : (
                <PreviewTab productId={productId} />
              )}
            </div>

            {/* Save bar for playground edits */}
            <div
              className={`pointer-events-none absolute inset-x-0 bottom-0 flex justify-center px-6 pb-4 transition-[opacity,transform] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${
                isDirty ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
              }`}
            >
              <div className="pointer-events-auto flex w-full max-w-[560px] items-center justify-between gap-3 rounded-panel border border-line-strong bg-surface px-4 py-2.5 shadow-[0_12px_32px_-12px_rgb(0_0_0_/_0.7)]">
                <p className="text-[12.5px] text-muted">
                  Unsaved changes · writes with{" "}
                  <code className="font-mono text-[11.5px]">if_revision r{editing?.baseRevision}</code>
                </p>
                <div className="flex shrink-0 items-center gap-2">
                  <Button size="sm" variant="ghost" onClick={() => discardEdits(productId)}>
                    Discard
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={saving}
                    onClick={async () => {
                      setSaving(true);
                      await saveEdits(productId);
                      setSaving(false);
                    }}
                  >
                    {saving ? "Saving…" : "Save changes"}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <p className="flex items-center justify-center gap-1 pt-2 text-center text-[10.5px] text-faint">
        Workbench exploration — same products, receipts, and lifecycle as the studio
        <CaretRight size={9} aria-hidden />
        nothing goes Live without a human
      </p>
    </div>
  );
}
