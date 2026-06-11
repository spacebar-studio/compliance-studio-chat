import { useState } from "react";
import { DeviceMobile, DeviceTablet, Monitor, ShieldCheck, X } from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";
import { useStudio, usePreviewParams } from "../store";
import type { ProductConfig } from "../data/types";
import { JURISDICTIONS } from "../data/jurisdictions";
import { testKeyFor } from "../data/seeds";
import { Field, Select, Tooltip } from "./primitives";
import { SkeletonReveal, SlidingTabs, SuccessCheck } from "../lib/transitions";

type PreviewScreen = "gate" | "parent" | "verify";
type Device = "mobile" | "tablet" | "desktop";

/** Outer bezel dimensions (border-box). The screen fills inside. */
const DEVICES: Record<
  Device,
  { w: number; h: number; bezel: string; screen: string; label: string; icon: Icon }
> = {
  mobile: {
    w: 282,
    h: 568,
    bezel: "rounded-[42px] border-[9px]",
    screen: "rounded-[33px]",
    label: "Mobile",
    icon: DeviceMobile,
  },
  tablet: {
    w: 346,
    h: 478,
    bezel: "rounded-[30px] border-[9px]",
    screen: "rounded-[21px]",
    label: "Tablet",
    icon: DeviceTablet,
  },
  desktop: {
    w: 362,
    h: 396,
    bezel: "rounded-[14px] border-[5px]",
    screen: "rounded-[9px]",
    label: "Desktop",
    icon: Monitor,
  },
};

function timeAgo(iso: string | null): string {
  if (!iso) return "";
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

function effectiveAge(config: ProductConfig, jurisdictionCode: string, key: string, base: number) {
  const jur = config.jurisdictions.find((j) => j.code === jurisdictionCode);
  const o = jur?.overrides.find((x) => x.permissionKey === key);
  return o ? Math.max(o.minAge, base) : base;
}

function consentAgeFor(config: ProductConfig, jurisdictionCode: string) {
  const jur = config.jurisdictions.find((j) => j.code === jurisdictionCode);
  return jur?.consentAge ?? config.baseline.defaultConsentAge;
}

const CONSENT_METHOD_LABEL: Record<ProductConfig["baseline"]["consentMethod"], string> = {
  "email-id": "email + ID check",
  "credit-card": "card check",
  "email-only": "email confirmation",
};

/* ---------------------------------------------------------------- */
/* Phone screen: the end-user age gate                               */
/* ---------------------------------------------------------------- */

function AgeGateWidget({
  config,
  jurisdictionCode,
  testAge,
}: {
  config: ProductConfig;
  jurisdictionCode: string;
  testAge: number;
}) {
  const info = JURISDICTIONS[jurisdictionCode];
  const consentAge = consentAgeFor(config, jurisdictionCode);
  const needsConsent = testAge < consentAge;

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-surface">
      <div className="flex items-center justify-center gap-1.5 pt-6 pb-4 text-faint">
        <ShieldCheck size={12} weight="bold" />
        <span className="text-[10.5px] font-[550]">Age check by k-ID</span>
      </div>

      <div className="flex flex-col items-center px-5 text-center">
        <span className="flex h-11 w-11 items-center justify-center rounded-[13px] bg-primary text-[17px] font-[650] text-primary-ink">
          {config.name.charAt(0)}
        </span>
        <p className="mt-2 text-[15px] font-[650] tracking-[-0.01em]">{config.name}</p>
        <p className="mt-1.5 text-[13px] font-[600] text-ink">
          {needsConsent ? "A parent or guardian needs to approve" : "You're all set"}
        </p>
        <p className="mt-1 text-[11px] leading-snug text-muted">
          {needsConsent
            ? `In ${info.name}, players under ${consentAge} need a guardian's OK before these features turn on.`
            : `Based on your age, here's how ${config.name} is set up for you in ${info.name}.`}
        </p>
      </div>

      <div className="mx-4 mt-4 flex flex-col divide-y divide-line/70 rounded-[14px] border border-line">
        {config.permissions.map((perm) => {
          const eff = effectiveAge(config, jurisdictionCode, perm.key, perm.minAge);
          const allowed = testAge >= eff;
          // A hard floor at 18+ can't be opened by a guardian; everything
          // else under the consent age goes through parental approval.
          const hardLocked = !allowed && eff >= 18;
          return (
            <div key={perm.key} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-[12px] font-[550] text-ink">{perm.name}</p>
                <p className="truncate text-[10.5px] text-faint">{perm.description}</p>
              </div>
              {!needsConsent && allowed ? (
                <span className="relative h-[18px] w-[30px] shrink-0 rounded-full bg-success" aria-label="On">
                  <span className="absolute right-[2px] top-[2px] h-[14px] w-[14px] rounded-full bg-white" />
                </span>
              ) : needsConsent && !hardLocked && perm.managedBy === "guardian" ? (
                <span className="shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-[600] text-accent-deep">
                  Parent approves
                </span>
              ) : (
                <span className="shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-[600] text-muted">
                  From {eff}+
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-auto px-4 pb-4 pt-4">
        {needsConsent ? (
          <>
            <button className="pressable h-9 w-full rounded-full bg-primary text-[12.5px] font-[600] text-primary-ink">
              Invite a parent or guardian
            </button>
            {config.baseline.ageAssurance === "verified" ? (
              <button className="pressable mt-1.5 h-9 w-full rounded-full border border-line text-[12.5px] font-[600] text-ink">
                Verify my age instead
              </button>
            ) : null}
          </>
        ) : (
          <button className="pressable h-9 w-full rounded-full bg-primary text-[12.5px] font-[600] text-primary-ink">
            Continue to {config.name}
          </button>
        )}
        <p className="mt-3 pb-1 text-center text-[9.5px] text-faint">
          Powered by k-ID · {info.regulation}
        </p>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Phone screen: what the guardian sees                              */
/* ---------------------------------------------------------------- */

function MiniToggle({
  on,
  onChange,
  label,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-[18px] w-[30px] shrink-0 rounded-full transition-colors duration-150 ${
        on ? "bg-success" : "bg-surface-2"
      }`}
    >
      <span
        className={`absolute top-[2px] h-[14px] w-[14px] rounded-full bg-white shadow-sm transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${
          on ? "translate-x-[14px]" : "translate-x-[2px]"
        }`}
        style={{ left: 0 }}
      />
    </button>
  );
}

function ParentApprovalScreen({
  config,
  jurisdictionCode,
  testAge,
}: {
  config: ProductConfig;
  jurisdictionCode: string;
  testAge: number;
}) {
  const info = JURISDICTIONS[jurisdictionCode];
  const consentAge = consentAgeFor(config, jurisdictionCode);
  const grantable = config.permissions.filter(
    (perm) =>
      perm.managedBy === "guardian" &&
      effectiveAge(config, jurisdictionCode, perm.key, perm.minAge) < 18
  );
  const [granted, setGranted] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(grantable.map((perm) => [perm.key, true]))
  );
  const [approved, setApproved] = useState(false);
  const grantedCount = Object.values(granted).filter(Boolean).length;

  if (approved) {
    return (
      <div className="flex h-full flex-col items-center justify-center bg-surface px-6 text-center">
        <SuccessCheck show size={34} className="text-success" />
        <p className="mt-4 text-[14px] font-[650]">Approved</p>
        <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
          Alex can play {config.name} with {grantedCount} of {grantable.length} features on. You
          can change this anytime from your k-ID family settings.
        </p>
        <button
          onClick={() => setApproved(false)}
          className="pressable mt-5 rounded-full border border-line px-4 py-1.5 text-[11px] font-[600] text-muted hover:text-ink"
        >
          Replay this screen
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-surface">
      <div className="flex items-center justify-center gap-1.5 pt-6 pb-4 text-faint">
        <ShieldCheck size={12} weight="bold" />
        <span className="text-[10.5px] font-[550]">Guardian consent by k-ID</span>
      </div>

      <div className="flex flex-col items-center px-5 text-center">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-[15px] font-[650] text-accent-deep">
          A
        </span>
        <p className="mt-2 text-[13px] font-[650]">Alex, {testAge}, wants to play</p>
        <p className="text-[15px] font-[650] tracking-[-0.01em] text-ink">{config.name}</p>
        <p className="mt-1 text-[11px] leading-snug text-muted">
          {info.name} requires your OK for players under {consentAge}. Choose what Alex can use;
          you confirm with a quick {CONSENT_METHOD_LABEL[config.baseline.consentMethod]}.
        </p>
      </div>

      <div className="mx-4 mt-4 flex flex-col divide-y divide-line/70 rounded-[14px] border border-line">
        {grantable.length === 0 ? (
          <p className="px-3 py-3 text-center text-[11px] text-muted">
            Nothing needs your approval at this age.
          </p>
        ) : (
          grantable.map((perm) => (
            <div key={perm.key} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-[12px] font-[550] text-ink">{perm.name}</p>
                <p className="truncate text-[10.5px] text-faint">{perm.description}</p>
              </div>
              <MiniToggle
                on={granted[perm.key] ?? false}
                onChange={(v) => setGranted((g) => ({ ...g, [perm.key]: v }))}
                label={`Allow ${perm.name}`}
              />
            </div>
          ))
        )}
      </div>

      <div className="mt-auto px-4 pb-4 pt-4">
        <button
          onClick={() => setApproved(true)}
          className="pressable h-9 w-full rounded-full bg-primary text-[12.5px] font-[600] text-primary-ink"
        >
          Approve {grantedCount} of {grantable.length}
        </button>
        <button className="pressable mt-1.5 h-9 w-full rounded-full text-[12px] font-[600] text-muted">
          Not now
        </button>
        <p className="mt-2 pb-1 text-center text-[9.5px] text-faint">
          Powered by k-ID · {info.regulation}
        </p>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Phone screen: age verification methods                            */
/* ---------------------------------------------------------------- */

function VerifyScreen({ config }: { config: ProductConfig }) {
  const { ageAssurance, assuranceMethod, assuranceConfidence } = config.baseline;
  const [picked, setPicked] = useState<string | null>(null);

  if (ageAssurance === "declared") {
    return (
      <div className="flex h-full flex-col bg-surface px-5">
        <div className="flex items-center justify-center gap-1.5 pt-6 pb-4 text-faint">
          <ShieldCheck size={12} weight="bold" />
          <span className="text-[10.5px] font-[550]">Age check by k-ID</span>
        </div>
        <p className="text-[15px] font-[650] tracking-[-0.01em]">When were you born?</p>
        <p className="mt-1 text-[11px] leading-snug text-muted">
          Your baseline uses self-declared age, so this is the whole check.
        </p>
        <div className="mt-6 flex gap-2.5">
          {["DD", "MM", "YYYY"].map((ph) => (
            <div
              key={ph}
              className={`flex h-11 items-center justify-center rounded-[10px] border border-line bg-bg font-mono text-[13px] text-faint ${
                ph === "YYYY" ? "flex-[1.6]" : "flex-1"
              }`}
            >
              {ph}
            </div>
          ))}
        </div>
        <div className="mt-auto pb-5">
          <button className="pressable h-9 w-full rounded-full bg-primary text-[12.5px] font-[600] text-primary-ink">
            Continue
          </button>
          <p className="mt-2 text-center text-[9.5px] leading-relaxed text-faint">
            Switch the baseline to verified age assurance and real checks appear here.
          </p>
        </div>
      </div>
    );
  }

  const methods = [
    {
      key: "face",
      name: "Face scan",
      desc: "Camera estimates your age on device",
      time: "Instant",
      detail: `${assuranceConfidence}% confidence floor`,
      recommended: assuranceMethod === "facial-estimation",
    },
    {
      key: "id",
      name: "ID upload",
      desc: "Government ID, checked then deleted",
      time: "~2 min",
      detail: null,
      recommended: assuranceMethod === "id-document",
    },
  ].sort((a, b) => Number(b.recommended) - Number(a.recommended));

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-surface px-5">
      <div className="flex items-center justify-center gap-1.5 pt-6 pb-4 text-faint">
        <ShieldCheck size={12} weight="bold" />
        <span className="text-[10.5px] font-[550]">Age check by k-ID</span>
      </div>
      <div className="px-0.5">
        <p className="text-[15px] font-[650] tracking-[-0.01em]">Verify your age</p>
        <p className="mt-1.5 text-[11px] leading-snug text-muted">
          A quick check to keep playing safely. Pick whichever feels right.
        </p>
      </div>

      <div className="mt-5 flex flex-col gap-2.5">
        {methods.map((m) => {
          const active = picked === m.key;
          return (
            <button
              key={m.key}
              onClick={() => setPicked(m.key)}
              aria-pressed={active}
              className={`pressable rounded-[14px] border p-3.5 text-left transition-colors duration-150 ${
                active
                  ? "border-primary/60 bg-primary-soft"
                  : "border-line bg-bg hover:border-line-strong"
              }`}
            >
              <div className="flex items-center gap-2">
                <p className="text-[12px] font-[650] text-ink">{m.name}</p>
                <span
                  className={`rounded-full px-1.5 py-px text-[9px] font-[600] ${
                    active ? "bg-primary/25 text-primary-strong" : "bg-surface-2 text-muted"
                  }`}
                >
                  {m.time}
                </span>
                {m.recommended ? (
                  <span className="ml-auto text-[9px] font-[600] text-primary-strong">
                    Recommended
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-[10.5px] leading-snug text-muted">{m.desc}</p>
              {m.detail ? (
                <p className="mt-0.5 font-mono text-[9.5px] text-faint">{m.detail}</p>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="mt-5 rounded-[14px] bg-surface-2/60 p-4">
        <p className="text-[10.5px] font-[600] text-ink">We're committed to your privacy</p>
        <ul className="mt-2 flex flex-col gap-1.5">
          {["Photos deleted immediately", "Your data is never shared", "Encrypted end to end"].map(
            (line) => (
              <li key={line} className="flex items-center gap-1.5 text-[10px] text-muted">
                <span className="h-1 w-1 shrink-0 rounded-full bg-success" />
                {line}
              </li>
            )
          )}
        </ul>
      </div>

      <div className="mt-auto pb-5 pt-4">
        <button
          disabled={!picked}
          className="pressable h-9 w-full rounded-full bg-primary text-[12.5px] font-[600] text-primary-ink disabled:bg-surface-2 disabled:text-faint"
        >
          {picked ? "Continue" : "Choose a method"}
        </button>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Skeleton while a push propagates                                  */
/* ---------------------------------------------------------------- */

function WidgetSkeleton() {
  return (
    <div className="flex h-full flex-col bg-surface px-5 pt-7">
      <div className="mx-auto h-3 w-24 rounded-full bg-surface-2" />
      <div className="mx-auto mt-5 h-12 w-12 rounded-[14px] bg-surface-2" />
      <div className="mx-auto mt-3 h-3.5 w-28 rounded-full bg-surface-2" />
      <div className="mx-auto mt-3 h-3 w-44 rounded-full bg-surface-2" />
      <div className="mt-6 flex flex-col gap-2">
        <div className="h-11 rounded-[12px] bg-surface-2" />
        <div className="h-11 rounded-[12px] bg-surface-2" />
        <div className="h-11 rounded-[12px] bg-surface-2" />
      </div>
      <div className="mt-auto mb-4 h-9 rounded-full bg-surface-2" />
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Device chrome                                                     */
/* ---------------------------------------------------------------- */

function BrowserBar({ name }: { name: string }) {
  const host = name.toLowerCase().replace(/[^a-z0-9]+/g, "") || "product";
  return (
    <div className="flex h-7 items-center gap-2 border-b border-line bg-surface-2/60 px-3">
      <span className="flex gap-1.5" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-2 w-2 rounded-full bg-line-strong" />
        ))}
      </span>
      <span className="mx-auto flex-1 truncate rounded-[5px] bg-bg/70 px-2.5 py-0.5 text-center font-mono text-[9px] text-faint">
        {host}.app/age-check
      </span>
    </div>
  );
}

/**
 * On desktop the widget renders the way the hosted web flow does: a
 * centered card on a page backdrop. Mobile and tablet stay full-bleed.
 */
function ScreenChrome({ device, children }: { device: Device; children: React.ReactNode }) {
  if (device !== "desktop") return <>{children}</>;
  return (
    <div className="flex h-full items-center justify-center bg-bg/70 px-7 py-4">
      <div className="h-full w-full max-w-[280px] overflow-hidden rounded-[16px] border border-line bg-surface shadow-[0_16px_40px_-16px_rgb(0_0_0_/_0.7)]">
        {children}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* The pane                                                          */
/* ---------------------------------------------------------------- */

export function PreviewPane({ overlay = false }: { overlay?: boolean }) {
  const productId = useStudio((s) => s.selectedId);
  const p = useStudio((s) => s.products[s.selectedId]);
  const runtime = useStudio((s) => s.previewRuntime[s.selectedId]);
  const params = usePreviewParams(productId);
  const setPreviewParam = useStudio((s) => s.setPreviewParam);
  const pushToTest = useStudio((s) => s.pushToTest);
  const setPreviewOpen = useStudio((s) => s.setPreviewOpen);
  const [screen, setScreen] = useState<PreviewScreen>("gate");
  const [device, setDevice] = useState<Device>("mobile");
  const d = DEVICES[device];

  const test = p.environments.test;
  const propagating = runtime?.propagating ?? false;
  const stale = test.version !== null && test.version < p.draftVersion;
  const snapshot = test.snapshot;

  const marketCodes = (snapshot ?? p.config).jurisdictions.map((j) => j.code);
  const paramJurisdiction = marketCodes.includes(params.jurisdiction)
    ? params.jurisdiction
    : (marketCodes[0] ?? "GB");

  return (
    <aside
      className={`flex w-[400px] shrink-0 flex-col border-l border-line bg-surface ${
        overlay ? "h-full shadow-[-12px_0_40px_rgb(0_0_0_/_0.6)]" : ""
      }`}
      aria-label="Live preview"
    >
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-line px-5">
        <div className="flex items-center gap-2.5">
          <h2 className="text-[13.5px] font-[650]">Live preview</h2>
          <span className="rounded-full bg-primary-soft px-2.5 py-1 text-[10.5px] font-[600] text-primary-strong">
            Test environment
          </span>
        </div>
        {overlay ? (
          <button
            onClick={() => setPreviewOpen(false)}
            className="pressable flex h-7 w-7 items-center justify-center rounded-[6px] text-muted hover:bg-surface-2 hover:text-ink"
            aria-label="Close preview"
          >
            <X size={14} weight="bold" />
          </button>
        ) : null}
      </div>

      {snapshot ? (
        <div className="flex gap-3 border-b border-line px-5 py-3.5">
          <Field label="Jurisdiction" htmlFor="preview-jur" className="flex-1">
            <Select
              id="preview-jur"
              value={paramJurisdiction}
              onChange={(e) => setPreviewParam(productId, { jurisdiction: e.target.value })}
            >
              {marketCodes.map((code) => (
                <option key={code} value={code}>
                  {JURISDICTIONS[code].flag} {JURISDICTIONS[code].name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Test age" htmlFor="preview-age" className="w-20">
            <input
              id="preview-age"
              type="number"
              min={4}
              max={25}
              value={params.testAge}
              onChange={(e) =>
                setPreviewParam(productId, {
                  testAge: Math.max(4, Math.min(25, Number(e.target.value) || 4)),
                })
              }
              className="h-8.5 w-full rounded-ctl border border-line bg-bg px-2.5 text-[13px] hover:border-line-strong focus:border-primary transition-colors duration-150"
            />
          </Field>
        </div>
      ) : null}

      {stale && !propagating ? (
        <div className="flex items-center justify-between gap-2 border-b border-accent/30 bg-accent-soft/60 px-5 py-2.5">
          <p className="text-[11.5px] leading-snug text-accent-deep">
            Showing Test v{test.version}. Your draft is at v{p.draftVersion}.
          </p>
          <button
            onClick={() => pushToTest(productId)}
            className="pressable shrink-0 rounded-[6px] px-1.5 py-0.5 text-[11.5px] font-[600] text-accent-deep underline decoration-accent/50 underline-offset-2 hover:decoration-accent"
          >
            Push to Test
          </button>
        </div>
      ) : null}

      <div className="pane-scroll flex flex-1 flex-col items-center overflow-y-auto px-4 py-6">
        <div className={`mb-6 flex w-full max-w-[362px] items-center px-1 ${snapshot ? "justify-between" : "justify-end"}`}>
          {snapshot ? (
            <SlidingTabs
              label="Previewed screen"
              size="sm"
              options={[
                { value: "gate", label: "Age gate" },
                { value: "parent", label: "Parent" },
                { value: "verify", label: "Verify" },
              ]}
              value={screen}
              onChange={(v) => setScreen(v)}
            />
          ) : null}
          <div
            role="group"
            aria-label="Preview device"
            className="flex items-center gap-0.5 rounded-[10px] border border-line bg-bg p-1"
          >
            {(Object.keys(DEVICES) as Device[]).map((key) => {
              const dev = DEVICES[key];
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

        <div
          className={`border-black bg-black ring-1 ring-line-strong shadow-[0_24px_48px_-20px_rgb(0_0_0_/_0.8)] transition-[width,height,border-radius] duration-300 ease-[cubic-bezier(0.77,0,0.175,1)] motion-reduce:transition-none ${d.bezel}`}
          style={{ width: d.w, height: d.h }}
        >
          <div className={`h-full w-full overflow-hidden bg-surface ${d.screen}`}>
            {device === "desktop" ? <BrowserBar name={(snapshot ?? p.config).name} /> : null}
            <div className={device === "desktop" ? "h-[calc(100%-28px)]" : "h-full"}>
              {!snapshot ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 bg-surface px-7 text-center">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-2 text-muted">
                    <ShieldCheck size={18} />
                  </span>
                  <p className="text-[13px] font-[600] text-ink">Nothing in Test yet</p>
                  <p className="max-w-[26ch] text-[11.5px] leading-relaxed text-muted">
                    Push your draft to Test and the real age gate renders here, against this
                    product's own test key.
                  </p>
                </div>
              ) : (
                <SkeletonReveal
                  loading={propagating}
                  skeleton={<WidgetSkeleton />}
                  className="h-full"
                >
                  <div key={`${screen}-${paramJurisdiction}-${device}`} className="swap-in h-full">
                    <ScreenChrome device={device}>
                      {screen === "gate" ? (
                        <AgeGateWidget
                          config={snapshot}
                          jurisdictionCode={paramJurisdiction}
                          testAge={params.testAge}
                        />
                      ) : screen === "parent" ? (
                        <ParentApprovalScreen
                          config={snapshot}
                          jurisdictionCode={paramJurisdiction}
                          testAge={params.testAge}
                        />
                      ) : (
                        <VerifyScreen config={snapshot} />
                      )}
                    </ScreenChrome>
                  </div>
                </SkeletonReveal>
              )}
            </div>
          </div>
        </div>

        <p className="mt-5 text-center text-[11.5px] text-muted" role="status">
          {propagating
            ? `Propagating: re-fetching until the widget reflects v${test.version}`
            : test.version !== null
              ? `Reflects Test v${test.version} · pushed ${timeAgo(test.pushedAt)}`
              : "The preview never shows config that isn't really in Test."}
        </p>
        {snapshot ? (
          <p className="mt-1 text-center font-mono text-[10.5px] text-faint">
            {testKeyFor(p.id)}
          </p>
        ) : null}
      </div>
    </aside>
  );
}
