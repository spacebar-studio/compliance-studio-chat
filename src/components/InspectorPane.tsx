import { useEffect, useRef, useState } from "react";
import {
  ArrowCounterClockwise,
  Check,
  CircleNotch,
  Copy,
  GitBranch,
  WarningCircle,
} from "@phosphor-icons/react";
import { useStudio } from "../store";
import type { ProductConfig } from "../data/types";
import { DATA_ELEMENTS, JURISDICTIONS, PERMISSION_CATEGORIES } from "../data/jurisdictions";
import { testKeyFor } from "../data/seeds";
import { Badge, Button, Field, Select, SectionHeading, inputClass } from "./primitives";
import { SlidingTabs, SuccessCheck, useShake } from "../lib/transitions";

const AGE_OPTIONS = [6, 8, 10, 12, 13, 14, 16, 18, 19, 21];

function CodeRow({ label, code }: { label: string; code: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="flex items-center justify-between gap-3 rounded-panel border border-line px-4 py-2.5">
      <div className="flex min-w-0 items-baseline gap-3">
        <span className="w-14 shrink-0 text-[11.5px] font-[550] text-muted">{label}</span>
        <code className="truncate font-mono text-[12px] text-ink/90">{code}</code>
      </div>
      <button
        onClick={copy}
        className="pressable flex shrink-0 items-center gap-1.5 rounded-[6px] px-2 py-1 text-[11.5px] font-[550] text-muted hover:bg-surface-2 hover:text-ink"
      >
        {copied ? (
          <Check size={12} weight="bold" className="text-success" />
        ) : (
          <Copy size={12} weight="bold" />
        )}
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}

function RemoveSection({ productId }: { productId: string }) {
  const p = useStudio((s) => s.products[s.selectedId]);
  const canRemove = useStudio((s) => !s.products[productId].consumesSubscription && s.order.length > 1);
  const removeProduct = useStudio((s) => s.removeProduct);
  const [confirming, setConfirming] = useState(false);

  if (!canRemove) return null;

  return (
    <section className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-7">
      <div>
        <h3 className="text-[13px] font-[650]">Remove this product</h3>
        <p className="mt-1 max-w-[52ch] text-[12.5px] leading-relaxed text-muted">
          Deletes the draft and its receipts. Products holding a live subscription stay.
        </p>
      </div>
      {confirming ? (
        <span className="rise-in flex shrink-0 items-center gap-2">
          <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
            Keep it
          </Button>
          <Button size="sm" variant="danger" onClick={() => removeProduct(productId)}>
            Remove {p.config.name}
          </Button>
        </span>
      ) : (
        <Button size="sm" variant="secondary" onClick={() => setConfirming(true)}>
          Remove product
        </Button>
      )}
    </section>
  );
}

function AgeSelect({
  id,
  value,
  onChange,
}: {
  id: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <Select id={id} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-24">
      {AGE_OPTIONS.map((a) => (
        <option key={a} value={a}>
          {a}+
        </option>
      ))}
    </Select>
  );
}

function ChipToggles({
  options,
  values,
  onToggle,
  label,
}: {
  options: { value: string; label: string }[];
  values: string[];
  onToggle: (v: string) => void;
  label: string;
}) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
      {options.map((o) => {
        const on = values.includes(o.value);
        return (
          <button
            key={o.value}
            onClick={() => onToggle(o.value)}
            aria-pressed={on}
            className={`pressable rounded-full border px-3 py-1.5 text-[12px] font-[550] transition-colors duration-150 ${
              on
                ? "border-primary/50 bg-primary-soft text-primary-strong"
                : "border-line text-muted hover:border-line-strong hover:text-ink"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

function ToggleRow({
  title,
  desc,
  on,
  onChange,
}: {
  title: string;
  desc: string;
  on: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-panel border border-line px-4 py-3">
      <div className="min-w-0">
        <p className="text-[13px] font-[600]">{title}</p>
        <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{desc}</p>
      </div>
      <button
        role="switch"
        aria-checked={on}
        aria-label={title}
        onClick={() => onChange(!on)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-150 ${
          on ? "bg-primary" : "bg-surface-2"
        }`}
      >
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${
            on ? "translate-x-[24px]" : "translate-x-1"
          }`}
          style={{ left: 0 }}
        />
      </button>
    </div>
  );
}

export function InspectorPane() {
  const productId = useStudio((s) => s.selectedId);
  const p = useStudio((s) => s.products[s.selectedId]);
  const editing = useStudio((s) => s.editing[s.selectedId]);
  const updateEdit = useStudio((s) => s.updateEdit);
  const saveEdits = useStudio((s) => s.saveEdits);
  const discardEdits = useStudio((s) => s.discardEdits);
  const reloadFromServer = useStudio((s) => s.reloadFromServer);
  const simulateDashboardEdit = useStudio((s) => s.simulateDashboardEdit);

  const cfg: ProductConfig = editing?.draft ?? p.config;
  const isDirty = editing !== undefined && JSON.stringify(editing.draft) !== JSON.stringify(p.config);
  const conflict = editing?.conflict ?? false;

  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const { ref: shakeRef, shake } = useShake();
  const lastShake = useRef(0);

  useEffect(() => {
    if (editing && editing.shakeNonce > lastShake.current) {
      lastShake.current = editing.shakeNonce;
      shake();
    }
    if (!editing) lastShake.current = 0;
  }, [editing, shake]);

  const mutate = (fn: (draft: ProductConfig) => ProductConfig) => updateEdit(productId, fn);

  const onSave = async () => {
    setSaving(true);
    await saveEdits(productId);
    setSaving(false);
    const stillConflicted = useStudio.getState().editing[productId]?.conflict;
    if (!stillConflicted) {
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 2200);
    }
  };

  if (!p.configured) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-8 px-6">
        <div className="max-w-[40ch] text-center">
          <p className="text-[14px] font-[600]">Nothing to inspect yet</p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
            Describe your product in the Build tab first. Once the assistant writes the draft,
            every field it set becomes editable here.
          </p>
        </div>
        <div className="w-full max-w-[560px]">
          <RemoveSection productId={productId} />
        </div>
      </div>
    );
  }

  const recentReceipts = [...p.receipts].reverse().slice(0, 6);

  return (
    <div className="relative flex h-full flex-col">
      <div className="pane-scroll flex-1 overflow-y-auto px-6 pb-28 pt-6">
        <div className="mx-auto max-w-[660px]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <SectionHeading>Configuration</SectionHeading>
              <code className="font-mono text-[11.5px] text-faint">r{p.serverRevision}</code>
            </div>
            <button
              onClick={() => simulateDashboardEdit(productId)}
              title="Pretend a teammate edits this product in the k-ID dashboard right now"
              className="pressable flex items-center gap-1.5 rounded-[6px] px-2 py-1 text-[11.5px] font-[550] text-muted hover:bg-surface hover:text-ink"
            >
              <GitBranch size={12} weight="bold" />
              Simulate dashboard edit (demo)
            </button>
          </div>
          <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
            This mirrors Compliance Studio and writes back to it. Edits here and the assistant's
            writes land in the same truth the k-ID dashboard reads.
          </p>

          {conflict ? (
            <div className="rise-in mt-4 flex items-start justify-between gap-3 rounded-panel border border-danger/35 bg-danger-soft px-4 py-3">
              <div className="flex gap-2.5">
                <WarningCircle size={16} weight="bold" className="mt-0.5 shrink-0 text-danger" />
                <div>
                  <p className="text-[13px] font-[600] text-danger">
                    This product changed in the dashboard while you were editing
                  </p>
                  <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink/75">
                    Compliance Studio is at r{p.serverRevision}; your edits started from r
                    {editing?.baseRevision}. Saving now would clobber someone's change, so it was
                    rejected. Reload to pick up the latest; your unsaved edits will be discarded.
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                variant="danger"
                onClick={() => reloadFromServer(productId)}
                className="shrink-0"
              >
                <ArrowCounterClockwise size={12} weight="bold" />
                Reload r{p.serverRevision}
              </Button>
            </div>
          ) : null}

          {/* Product */}
          <section className="mt-7">
            <h3 className="text-[13px] font-[650]">Product</h3>
            <div className="mt-3 grid grid-cols-2 gap-4">
              <Field label="Name" htmlFor="cfg-name">
                <input
                  id="cfg-name"
                  className={inputClass}
                  value={cfg.name}
                  onChange={(e) => mutate((d) => ({ ...d, name: e.target.value }))}
                />
              </Field>
              <Field label="Category" htmlFor="cfg-category">
                <input
                  id="cfg-category"
                  className={inputClass}
                  value={cfg.category}
                  onChange={(e) => mutate((d) => ({ ...d, category: e.target.value }))}
                />
              </Field>
            </div>
          </section>

          {/* Baseline */}
          <section className="mt-8 border-t border-line pt-7">
            <h3 className="text-[13px] font-[650]">Compliance baseline</h3>
            <p className="mt-1 text-[12.5px] text-muted">
              The global floor every market starts from. Jurisdictions below can only tighten it.
            </p>
            <div className="mt-4 flex flex-wrap items-end gap-5">
              <Field label="Audience" htmlFor="cfg-audience">
                <Select
                  id="cfg-audience"
                  value={cfg.baseline.audience}
                  onChange={(e) =>
                    mutate((d) => ({
                      ...d,
                      baseline: { ...d.baseline, audience: e.target.value as ProductConfig["baseline"]["audience"] },
                    }))
                  }
                  className="w-40"
                >
                  <option value="children">Children</option>
                  <option value="teens">Teens</option>
                  <option value="mixed">Mixed audience</option>
                  <option value="adults">Adults</option>
                </Select>
              </Field>
              <Field label="Default consent age" htmlFor="cfg-consent">
                <AgeSelect
                  id="cfg-consent"
                  value={cfg.baseline.defaultConsentAge}
                  onChange={(v) =>
                    mutate((d) => ({ ...d, baseline: { ...d.baseline, defaultConsentAge: v } }))
                  }
                />
              </Field>
              <Field label="Age assurance">
                <SlidingTabs
                  label="Age assurance"
                  options={[
                    { value: "declared", label: "Declared" },
                    { value: "verified", label: "Verified" },
                  ]}
                  value={cfg.baseline.ageAssurance}
                  onChange={(v) =>
                    mutate((d) => ({ ...d, baseline: { ...d.baseline, ageAssurance: v } }))
                  }
                />
              </Field>
              <Field label="Guardian consent" htmlFor="cfg-consent-method">
                <Select
                  id="cfg-consent-method"
                  value={cfg.baseline.consentMethod}
                  onChange={(e) =>
                    mutate((d) => ({
                      ...d,
                      baseline: {
                        ...d.baseline,
                        consentMethod: e.target.value as ProductConfig["baseline"]["consentMethod"],
                      },
                    }))
                  }
                  className="w-40"
                >
                  <option value="email-id">Email + ID</option>
                  <option value="credit-card">Card check</option>
                  <option value="email-only">Email only</option>
                </Select>
              </Field>
            </div>

            {cfg.baseline.ageAssurance === "verified" ? (
              <div className="rise-in mt-5 flex flex-wrap items-end gap-x-8 gap-y-4 rounded-panel border border-line bg-surface/50 px-4 py-3.5">
                <Field label="Verification method">
                  <SlidingTabs
                    size="sm"
                    label="Verification method"
                    options={[
                      { value: "facial-estimation", label: "Face scan" },
                      { value: "id-document", label: "ID document" },
                    ]}
                    value={cfg.baseline.assuranceMethod}
                    onChange={(v) =>
                      mutate((d) => ({ ...d, baseline: { ...d.baseline, assuranceMethod: v } }))
                    }
                  />
                </Field>
                {cfg.baseline.assuranceMethod === "facial-estimation" ? (
                  <Field
                    label={`Confidence floor · ${cfg.baseline.assuranceConfidence}%`}
                    htmlFor="cfg-confidence"
                    className="w-44"
                  >
                    <input
                      id="cfg-confidence"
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
                ) : (
                  <p className="max-w-[34ch] pb-1 text-[11.5px] leading-relaxed text-faint">
                    Government ID, checked against the consent age and deleted after the check.
                  </p>
                )}
              </div>
            ) : null}

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <Field label="Age appeal methods" help="How a player disputes an age result.">
                <ChipToggles
                  label="Age appeal methods"
                  options={[
                    { value: "credit-card", label: "Credit card check" },
                    { value: "id-scan", label: "ID scan" },
                    { value: "ta-consent", label: "Trusted adult consent" },
                    { value: "ssn-us", label: "SSN check (US)" },
                  ]}
                  values={cfg.baseline.appealMethods}
                  onToggle={(v) =>
                    mutate((d) => ({
                      ...d,
                      baseline: {
                        ...d.baseline,
                        appealMethods: d.baseline.appealMethods.includes(v as never)
                          ? d.baseline.appealMethods.filter((x) => x !== v)
                          : [...d.baseline.appealMethods, v as ProductConfig["baseline"]["appealMethods"][number]],
                      },
                    }))
                  }
                />
              </Field>
              <Field label="Parent assistance" help="How a child reaches their trusted adult from the gate.">
                <ChipToggles
                  label="Parent assistance"
                  options={[
                    { value: "email-ta", label: "Email a trusted adult" },
                    { value: "qr-code", label: "QR code" },
                    { value: "otp-code", label: "OTP code" },
                  ]}
                  values={cfg.baseline.parentAssistance}
                  onToggle={(v) =>
                    mutate((d) => ({
                      ...d,
                      baseline: {
                        ...d.baseline,
                        parentAssistance: d.baseline.parentAssistance.includes(v as never)
                          ? d.baseline.parentAssistance.filter((x) => x !== v)
                          : [...d.baseline.parentAssistance, v as ProductConfig["baseline"]["parentAssistance"][number]],
                      },
                    }))
                  }
                />
              </Field>
            </div>
          </section>

          {/* Data notices */}
          <section className="mt-8 border-t border-line pt-7">
            <h3 className="text-[13px] font-[650]">Data notices</h3>
            <p className="mt-1 text-[12.5px] text-muted">
              Every data element the product collects, disclosed to trusted adults before consent.
            </p>
            <div className="mt-4">
              <ChipToggles
                label="Data elements"
                options={Object.entries(DATA_ELEMENTS).map(([value, label]) => ({ value, label }))}
                values={cfg.dataNotices}
                onToggle={(v) =>
                  mutate((d) => ({
                    ...d,
                    dataNotices: d.dataNotices.includes(v)
                      ? d.dataNotices.filter((x) => x !== v)
                      : [...d.dataNotices, v],
                  }))
                }
              />
            </div>
          </section>

          {/* Product access & engine */}
          <section className="mt-8 border-t border-line pt-7">
            <h3 className="text-[13px] font-[650]">Product access & engine</h3>
            <p className="mt-1 text-[12.5px] text-muted">
              Global access restrictions and how the compliance engine resolves each market.
            </p>
            <div className="mt-4 flex flex-wrap items-end gap-5">
              <Field label="Minimum age restriction" htmlFor="cfg-minage">
                <Select
                  id="cfg-minage"
                  value={cfg.baseline.minAgeMode}
                  onChange={(e) =>
                    mutate((d) => ({
                      ...d,
                      baseline: { ...d.baseline, minAgeMode: e.target.value as ProductConfig["baseline"]["minAgeMode"] },
                    }))
                  }
                  className="w-48"
                >
                  <option value="none">None (all ages enter)</option>
                  <option value="civil">Civil age of majority</option>
                  <option value="digital-consent">Digital consent age</option>
                  <option value="custom">Custom age</option>
                </Select>
              </Field>
              {cfg.baseline.minAgeMode === "custom" ? (
                <Field label="Custom minimum age" htmlFor="cfg-customage">
                  <AgeSelect
                    id="cfg-customage"
                    value={cfg.baseline.customMinAge}
                    onChange={(v) =>
                      mutate((d) => ({ ...d, baseline: { ...d.baseline, customMinAge: v } }))
                    }
                  />
                </Field>
              ) : null}
              <Field label="Engine baseline">
                <SlidingTabs
                  size="sm"
                  label="Engine baseline"
                  options={[
                    { value: "best-practice", label: "Best practice" },
                    { value: "regulator-guidance", label: "Regulator guidance" },
                  ]}
                  value={cfg.baseline.engineBaseline}
                  onChange={(v) =>
                    mutate((d) => ({ ...d, baseline: { ...d.baseline, engineBaseline: v } }))
                  }
                />
              </Field>
            </div>
            <p className="mt-2 text-[11.5px] leading-relaxed text-faint">
              {cfg.baseline.engineBaseline === "best-practice"
                ? "Best practice: the most conservative configuration; may exceed what each market legally requires."
                : "Regulator guidance: follows configurations indicated by regulatory authorities per market."}
            </p>
            <div className="mt-4 flex flex-col gap-2.5">
              <ToggleRow
                title="Data Lite mode"
                desc="Let players in while consent is pending, collecting only what the service needs to run."
                on={cfg.baseline.dataLiteMode}
                onChange={(v) => mutate((d) => ({ ...d, baseline: { ...d.baseline, dataLiteMode: v } }))}
              />
              <ToggleRow
                title="Multi-product approval"
                desc="Surface this product as a pre-approval suggestion next to your other products in the Family Portal."
                on={cfg.baseline.multiProductApproval}
                onChange={(v) =>
                  mutate((d) => ({ ...d, baseline: { ...d.baseline, multiProductApproval: v } }))
                }
              />
            </div>
          </section>

          {/* Permissions */}
          <section className="mt-8 border-t border-line pt-7">
            <h3 className="text-[13px] font-[650]">Registered permissions</h3>
            <p className="mt-1 text-[12.5px] text-muted">
              The product's real features, registered by name so guardians manage them per child.
            </p>
            <div className="mt-4 flex flex-col gap-5">
              {PERMISSION_CATEGORIES.filter((cat) =>
                cfg.permissions.some((x) => x.category === cat)
              ).map((cat) => (
                <div key={cat}>
                  <p className="mb-2 text-[11.5px] font-[600] text-faint">{cat}</p>
                  <div className="flex flex-col gap-2.5">
                    {cfg.permissions
                      .filter((x) => x.category === cat)
                      .map((perm) => {
                        const mutatePerm = (patch: Partial<typeof perm>) =>
                          mutate((d) => ({
                            ...d,
                            permissions: d.permissions.map((x) =>
                              x.key === perm.key ? { ...x, ...patch } : x
                            ),
                          }));
                        return (
                          <div
                            key={perm.key}
                            className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-panel border border-line px-4 py-3"
                          >
                            <div className="min-w-0 flex-1 basis-48">
                              <p className="flex items-center gap-2 text-[13px] font-[600]">
                                {perm.name}
                                <code className="font-mono text-[10.5px] font-[500] text-faint">
                                  #{perm.key}
                                </code>
                              </p>
                              <p className="truncate text-[12px] text-muted">{perm.description}</p>
                            </div>
                            <button
                              onClick={() => mutatePerm({ essential: !perm.essential })}
                              aria-pressed={perm.essential}
                              title="The product can't function without it; consent screens say so"
                              className={`pressable rounded-full border px-2.5 py-1 text-[11px] font-[600] transition-colors duration-150 ${
                                perm.essential
                                  ? "border-accent/50 bg-accent-soft text-accent-deep"
                                  : "border-line text-faint hover:border-line-strong hover:text-muted"
                              }`}
                            >
                              Essential
                            </button>
                            <Field label="Minimum age" htmlFor={`perm-age-${perm.key}`}>
                              <AgeSelect
                                id={`perm-age-${perm.key}`}
                                value={perm.minAge}
                                onChange={(v) => mutatePerm({ minAge: v })}
                              />
                            </Field>
                            <Field label="Managed by" htmlFor={`perm-mgr-${perm.key}`}>
                              <Select
                                id={`perm-mgr-${perm.key}`}
                                value={perm.managedBy}
                                onChange={(e) =>
                                  mutatePerm({ managedBy: e.target.value as "guardian" | "user" })
                                }
                                className="w-32"
                              >
                                <option value="guardian">Guardian</option>
                                <option value="user">User</option>
                              </Select>
                            </Field>
                          </div>
                        );
                      })}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Jurisdictions */}
          <section className="mt-8 border-t border-line pt-7">
            <h3 className="text-[13px] font-[650]">Launch markets</h3>
            <p className="mt-1 text-[12.5px] text-muted">
              Per-jurisdiction overrides where local law is stricter than the baseline. Ask the
              assistant to add a market.
            </p>
            <div className="mt-4 flex flex-col gap-3">
              {cfg.jurisdictions.map((j, ji) => {
                const info = JURISDICTIONS[j.code];
                return (
                  <div key={j.code} className="rounded-panel border border-line px-4 py-3.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <p className="text-[13px] font-[600]">
                        {info.flag} {info.name}
                      </p>
                      <Badge tone="neutral">{info.regulation}</Badge>
                      <div className="ml-auto flex items-center gap-2">
                        <label
                          htmlFor={`jur-consent-${j.code}`}
                          className="text-[12px] font-[550] text-muted"
                        >
                          Consent age
                        </label>
                        <AgeSelect
                          id={`jur-consent-${j.code}`}
                          value={j.consentAge}
                          onChange={(v) =>
                            mutate((d) => ({
                              ...d,
                              jurisdictions: d.jurisdictions.map((x, xi) =>
                                xi === ji ? { ...x, consentAge: v } : x
                              ),
                            }))
                          }
                        />
                      </div>
                    </div>
                    {j.overrides.length > 0 ? (
                      <div className="mt-3 flex flex-col gap-1.5">
                        {j.overrides.map((o, oi) => {
                          const perm = cfg.permissions.find((x) => x.key === o.permissionKey);
                          return (
                            <div
                              key={o.permissionKey}
                              className="flex items-center justify-between gap-3 rounded-[8px] bg-surface px-3 py-2"
                            >
                              <p className="text-[12.5px]">
                                <span className="font-[550]">{perm?.name ?? o.permissionKey}</span>
                                <span className="text-muted"> tightened here</span>
                              </p>
                              <AgeSelect
                                id={`ovr-${j.code}-${o.permissionKey}`}
                                value={o.minAge}
                                onChange={(v) =>
                                  mutate((d) => ({
                                    ...d,
                                    jurisdictions: d.jurisdictions.map((x, xi) =>
                                      xi === ji
                                        ? {
                                            ...x,
                                            overrides: x.overrides.map((y, yi) =>
                                              yi === oi ? { ...y, minAge: v } : y
                                            ),
                                          }
                                        : x
                                    ),
                                  }))
                                }
                              />
                            </div>
                          );
                        })}
                      </div>
                    ) : null}
                    <p className="mt-2.5 text-[11.5px] leading-relaxed text-faint">{j.note}</p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Integration */}
          <section className="mt-8 border-t border-line pt-7">
            <h3 className="text-[13px] font-[650]">Integration</h3>
            <p className="mt-1 text-[12.5px] text-muted">
              Point the SDK at this product's test key and these exact surfaces render in your
              build. The live key is issued when the product goes Live.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <CodeRow label="Test key" code={testKeyFor(p.id)} />
              <CodeRow label="Install" code="npm install @k-id/compliance-sdk" />
            </div>
          </section>

          {/* Activity */}
          {recentReceipts.length > 0 ? (
            <section className="mt-8 border-t border-line pt-7">
              <h3 className="text-[13px] font-[650]">Recent writes</h3>
              <div className="mt-3 flex flex-col">
                {recentReceipts.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center gap-2.5 border-b border-line/60 py-2 last:border-b-0"
                  >
                    {r.status === "error" ? (
                      <WarningCircle size={13} weight="bold" className="shrink-0 text-danger" />
                    ) : r.status === "pending" ? (
                      <CircleNotch size={13} className="shrink-0 animate-spin text-muted motion-reduce:animate-none" />
                    ) : (
                      <SuccessCheck show size={13} className="shrink-0 text-success" />
                    )}
                    <code className="shrink-0 font-mono text-[11.5px] font-[550]">{r.tool}</code>
                    <span className="truncate text-[12px] text-muted">{r.summary}</span>
                    {r.status === "confirmed" ? (
                      <code className="ml-auto shrink-0 font-mono text-[10.5px] text-faint">
                        r{r.revision}
                      </code>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          <RemoveSection productId={productId} />
        </div>
      </div>

      {/* Save bar */}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 flex justify-center px-6 pb-5 transition-[opacity,transform] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${
          isDirty || justSaved ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
        }`}
      >
        <div className="t-input-wrap w-full max-w-[660px]">
          <div
            ref={shakeRef}
            className={`t-input pointer-events-auto flex items-center justify-between gap-3 rounded-panel border bg-surface px-4 py-2.5 shadow-[0_12px_32px_-12px_rgb(0_0_0_/_0.7)] ${
              conflict ? "is-error border-danger/50" : "border-line-strong"
            }`}
          >
            {justSaved && !isDirty ? (
              <span className="flex items-center gap-2 text-[12.5px] font-[550] text-success">
                <SuccessCheck show size={14} className="text-success" />
                Saved to Compliance Studio
              </span>
            ) : (
              <>
                <p className="text-[12.5px] text-muted">
                  Unsaved changes · Save writes with{" "}
                  <code className="font-mono text-[11.5px]">if_revision r{editing?.baseRevision}</code>
                </p>
                <div className="flex shrink-0 items-center gap-2">
                  <Button size="sm" variant="ghost" onClick={() => discardEdits(productId)}>
                    Discard
                  </Button>
                  <Button size="sm" variant="primary" onClick={onSave} disabled={saving || conflict}>
                    {saving ? "Saving…" : "Save changes"}
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
