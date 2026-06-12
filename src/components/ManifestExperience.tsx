import { useMemo, useState } from "react";
import { Check, Copy, FileCode, Play } from "@phosphor-icons/react";
import { useStudio } from "../store";
import type { ProductConfig } from "../data/types";
import { JURISDICTIONS, PERMISSION_LIBRARY } from "../data/jurisdictions";
import { jurisdictionFromLibrary, permissionFromLibrary, testKeyFor } from "../data/seeds";
import { stageLabel } from "./Sidebar";
import { Badge, Button, Select } from "./primitives";
import { SuccessCheck, useShake } from "../lib/transitions";

/**
 * Exploration v4 — "Manifest". Developer-native, no prompts: the whole
 * compliance setup is a declarative file you edit, the way infra teams
 * work. Edit -> Plan (a computed diff of exactly what would change) ->
 * Apply (one conflict-safe write, receipts as the audit trail). Pairs
 * with the SDK keys, ready for versioning in your own repo.
 */

interface Manifest {
  product: { name: string; category: string };
  baseline: {
    audience: string;
    consent_age: number;
    age_assurance: string;
    engine: string;
    data_lite: boolean;
  };
  permissions: Record<string, number>;
  markets: Record<string, number>;
  data_notices: string[];
}

function toManifest(cfg: ProductConfig): Manifest {
  return {
    product: { name: cfg.name, category: cfg.category },
    baseline: {
      audience: cfg.baseline.audience,
      consent_age: cfg.baseline.defaultConsentAge,
      age_assurance:
        cfg.baseline.ageAssurance === "verified"
          ? `verified:${cfg.baseline.assuranceMethod}@${cfg.baseline.assuranceConfidence}`
          : "declared",
      engine: cfg.baseline.engineBaseline,
      data_lite: cfg.baseline.dataLiteMode,
    },
    permissions: Object.fromEntries(cfg.permissions.map((x) => [x.key, x.minAge])),
    markets: Object.fromEntries(cfg.jurisdictions.map((j) => [j.code, j.consentAge])),
    data_notices: cfg.dataNotices,
  };
}

interface Op {
  kind: "+" | "-" | "~";
  path: string;
  detail: string;
}

function planOps(cfg: ProductConfig, m: Manifest): { ops: Op[]; next: ProductConfig } {
  const ops: Op[] = [];
  let next = structuredClone(cfg);

  if (m.product.name !== cfg.name) {
    ops.push({ kind: "~", path: "product.name", detail: `"${cfg.name}" → "${m.product.name}"` });
    next.name = m.product.name;
  }
  if (m.product.category !== cfg.category) {
    ops.push({ kind: "~", path: "product.category", detail: `"${cfg.category}" → "${m.product.category}"` });
    next.category = m.product.category;
  }
  if (m.baseline.consent_age !== cfg.baseline.defaultConsentAge) {
    ops.push({
      kind: "~",
      path: "baseline.consent_age",
      detail: `${cfg.baseline.defaultConsentAge} → ${m.baseline.consent_age}`,
    });
    next.baseline.defaultConsentAge = m.baseline.consent_age;
  }
  if (m.baseline.audience !== cfg.baseline.audience) {
    ops.push({ kind: "~", path: "baseline.audience", detail: `${cfg.baseline.audience} → ${m.baseline.audience}` });
    next.baseline.audience = m.baseline.audience as ProductConfig["baseline"]["audience"];
  }
  const wantVerified = m.baseline.age_assurance.startsWith("verified");
  if (wantVerified !== (cfg.baseline.ageAssurance === "verified")) {
    ops.push({
      kind: "~",
      path: "baseline.age_assurance",
      detail: `${cfg.baseline.ageAssurance} → ${wantVerified ? "verified" : "declared"}`,
    });
    next.baseline.ageAssurance = wantVerified ? "verified" : "declared";
  }
  if (m.baseline.engine !== cfg.baseline.engineBaseline) {
    ops.push({ kind: "~", path: "baseline.engine", detail: `${cfg.baseline.engineBaseline} → ${m.baseline.engine}` });
    next.baseline.engineBaseline = m.baseline.engine as ProductConfig["baseline"]["engineBaseline"];
  }
  if (m.baseline.data_lite !== cfg.baseline.dataLiteMode) {
    ops.push({ kind: "~", path: "baseline.data_lite", detail: `${cfg.baseline.dataLiteMode} → ${m.baseline.data_lite}` });
    next.baseline.dataLiteMode = m.baseline.data_lite;
  }

  for (const [key, age] of Object.entries(m.permissions)) {
    if (!PERMISSION_LIBRARY[key]) {
      ops.push({ kind: "-", path: `permissions.${key}`, detail: "unknown key — skipped (see catalog)" });
      continue;
    }
    const cur = cfg.permissions.find((x) => x.key === key);
    if (!cur) {
      ops.push({ kind: "+", path: `permissions.${key}`, detail: `register at ${age}+` });
      next.permissions.push({ ...permissionFromLibrary(key), minAge: age });
    } else if (cur.minAge !== age) {
      ops.push({ kind: "~", path: `permissions.${key}`, detail: `${cur.minAge}+ → ${age}+` });
      next.permissions = next.permissions.map((x) => (x.key === key ? { ...x, minAge: age } : x));
    }
  }
  for (const cur of cfg.permissions) {
    if (!(cur.key in m.permissions)) {
      ops.push({ kind: "-", path: `permissions.${cur.key}`, detail: "remove" });
      next.permissions = next.permissions.filter((x) => x.key !== cur.key);
    }
  }

  for (const [code, age] of Object.entries(m.markets)) {
    if (!JURISDICTIONS[code]) {
      ops.push({ kind: "-", path: `markets.${code}`, detail: "unknown market — skipped" });
      continue;
    }
    const cur = cfg.jurisdictions.find((j) => j.code === code);
    if (!cur) {
      ops.push({ kind: "+", path: `markets.${code}`, detail: `${JURISDICTIONS[code].name}, consent ${age}+` });
      next.jurisdictions.push({
        ...jurisdictionFromLibrary(code, Object.keys(m.permissions)),
        consentAge: age,
      });
    } else if (cur.consentAge !== age) {
      ops.push({ kind: "~", path: `markets.${code}`, detail: `consent ${cur.consentAge}+ → ${age}+` });
      next.jurisdictions = next.jurisdictions.map((j) => (j.code === code ? { ...j, consentAge: age } : j));
    }
  }
  for (const cur of cfg.jurisdictions) {
    if (!(cur.code in m.markets)) {
      ops.push({ kind: "-", path: `markets.${cur.code}`, detail: `remove ${JURISDICTIONS[cur.code].name}` });
      next.jurisdictions = next.jurisdictions.filter((j) => j.code !== cur.code);
    }
  }

  const addDn = m.data_notices.filter((d) => !cfg.dataNotices.includes(d));
  const rmDn = cfg.dataNotices.filter((d) => !m.data_notices.includes(d));
  for (const d of addDn) ops.push({ kind: "+", path: `data_notices.${d}`, detail: "declare" });
  for (const d of rmDn) ops.push({ kind: "-", path: `data_notices.${d}`, detail: "undeclare" });
  next.dataNotices = m.data_notices.filter((d) => true);

  return { ops, next };
}

const OP_STYLE: Record<Op["kind"], string> = {
  "+": "text-success",
  "-": "text-danger",
  "~": "text-accent-deep",
};

export function ManifestExperience() {
  const productId = useStudio((s) => s.selectedId);
  const p = useStudio((s) => s.products[s.selectedId]);
  const order = useStudio((s) => s.order);
  const products = useStudio((s) => s.products);
  const select = useStudio((s) => s.select);
  const updateEdit = useStudio((s) => s.updateEdit);
  const saveEdits = useStudio((s) => s.saveEdits);
  const discardEdits = useStudio((s) => s.discardEdits);
  const run = useStudio((s) => s.lifecycle[s.selectedId]);
  const pushToTest = useStudio((s) => s.pushToTest);
  const stage = stageLabel(p);

  const canonical = useMemo(() => JSON.stringify(toManifest(p.config), null, 2), [p.config]);
  const [text, setText] = useState<string | null>(null);
  const [plan, setPlan] = useState<{ ops: Op[]; next: ProductConfig } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState(false);
  const [copied, setCopied] = useState(false);
  const { ref: shakeRef, shake } = useShake();

  const value = text ?? canonical;
  const dirty = text !== null && text !== canonical;

  const doPlan = () => {
    setApplied(false);
    try {
      const m = JSON.parse(value) as Manifest;
      if (!m.product || !m.baseline || !m.permissions || !m.markets) throw new Error("missing sections");
      setError(null);
      setPlan(planOps(p.config, m));
    } catch (e) {
      setPlan(null);
      setError(e instanceof Error ? e.message : "invalid manifest");
      shake();
    }
  };

  const doApply = async () => {
    if (!plan || plan.ops.length === 0) return;
    setApplying(true);
    updateEdit(productId, () => plan.next);
    await saveEdits(productId);
    setApplying(false);
    setPlan(null);
    setText(null);
    setApplied(true);
    setTimeout(() => setApplied(false), 2400);
  };

  const recentReceipts = [...p.receipts].reverse().slice(0, 5);

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col">
      <header className="flex h-12 shrink-0 items-center gap-3 border-b border-line px-4">
        <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-primary text-primary-ink">
          <FileCode size={15} weight="bold" />
        </span>
        <div className="leading-tight">
          <p className="text-[13px] font-[650] tracking-[-0.01em]">Manifest</p>
          <p className="text-[10.5px] text-faint">config as code · edit → plan → apply</p>
        </div>
        <div className="ml-auto flex items-center gap-3">
          <span className={`flex items-center gap-1.5 text-[11.5px] font-[550] ${stage.className}`}>
            <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${stage.dot}`} />
            {stage.text}
          </span>
          <Select aria-label="Product" value={productId} onChange={(e) => select(e.target.value)} className="w-44">
            {order.map((id) => (
              <option key={id} value={id}>
                {products[id].config.name}
              </option>
            ))}
          </Select>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Editor */}
        <div className="flex min-w-0 flex-1 flex-col border-r border-line">
          <div className="flex h-10 shrink-0 items-center justify-between border-b border-line/70 bg-surface/40 px-4">
            <code className="font-mono text-[11.5px] text-muted">
              compliance.manifest.json
              {dirty ? <span className="text-accent-deep"> · modified</span> : null}
            </code>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(value).catch(() => {});
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="pressable flex items-center gap-1.5 rounded-[6px] px-2 py-1 text-[11.5px] font-[550] text-muted hover:bg-surface-2 hover:text-ink"
              >
                {copied ? <Check size={12} weight="bold" className="text-success" /> : <Copy size={12} weight="bold" />}
                {copied ? "Copied" : "Copy"}
              </button>
              {dirty ? (
                <button
                  onClick={() => {
                    setText(null);
                    setPlan(null);
                    setError(null);
                  }}
                  className="pressable rounded-[6px] px-2 py-1 text-[11.5px] font-[550] text-muted hover:bg-surface-2 hover:text-ink"
                >
                  Revert
                </button>
              ) : null}
            </div>
          </div>
          <div ref={shakeRef} className="t-input min-h-0 flex-1">
            <textarea
              value={value}
              onChange={(e) => {
                setText(e.target.value);
                setApplied(false);
              }}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                  e.preventDefault();
                  doPlan();
                }
              }}
              spellCheck={false}
              aria-label="Compliance manifest"
              className="pane-scroll h-full w-full resize-none bg-transparent px-5 py-4 font-mono text-[12.5px] leading-[1.75] text-ink/90 outline-none"
            />
          </div>
          <div className="flex h-12 shrink-0 items-center justify-between border-t border-line px-4">
            <p className="text-[11px] text-faint">
              {error ? (
                <span className="text-danger">Parse error: {error}</span>
              ) : (
                <>Schema: product · baseline · permissions (key → min age) · markets (code → consent age) · data_notices</>
              )}
            </p>
            <div className="flex items-center gap-2">
              <span className="hidden font-mono text-[10.5px] text-faint sm:block">⌘↩</span>
              <Button variant="primary" size="sm" onClick={doPlan}>
                <Play size={12} weight="fill" />
                Plan
              </Button>
            </div>
          </div>
        </div>

        {/* Plan + integration rail */}
        <aside className="flex w-[380px] shrink-0 flex-col" aria-label="Plan">
          <div className="pane-scroll flex-1 overflow-y-auto px-4 py-4">
            <p className="text-[11px] font-[600] text-faint">PLAN</p>
            {applied ? (
              <p className="rise-in mt-3 flex items-center gap-2 text-[12.5px] font-[550] text-success">
                <SuccessCheck show size={14} className="text-success" />
                Applied — one confirmed write, receipt below
              </p>
            ) : plan === null ? (
              <p className="mt-3 text-[12px] leading-relaxed text-muted">
                Edit the manifest, then Plan to see exactly what would change — nothing writes
                until you Apply.
              </p>
            ) : plan.ops.length === 0 ? (
              <p className="mt-3 text-[12px] text-muted">No changes — the manifest matches r{p.serverRevision}.</p>
            ) : (
              <>
                <div className="stagger-children mt-3 flex flex-col gap-1.5">
                  {plan.ops.map((op, i) => (
                    <div key={i} className="rise-in flex items-baseline gap-2 font-mono text-[11.5px]">
                      <span className={`w-3 shrink-0 font-[700] ${OP_STYLE[op.kind]}`}>{op.kind}</span>
                      <span className="shrink-0 text-ink/90">{op.path}</span>
                      <span className="min-w-0 truncate text-muted">{op.detail}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <Button variant="primary" size="sm" disabled={applying} onClick={doApply}>
                    {applying ? "Applying…" : `Apply ${plan.ops.length} change${plan.ops.length === 1 ? "" : "s"}`}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setPlan(null)}>
                    Cancel
                  </Button>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-faint">
                  Applies as one write with if_revision r{p.serverRevision}; rejected if the server
                  moved.
                </p>
              </>
            )}

            <div className="mt-6 border-t border-line pt-4">
              <p className="text-[11px] font-[600] text-faint">LIFECYCLE</p>
              <div className="mt-2.5 flex items-center gap-2">
                <code className="font-mono text-[11px] text-muted">
                  draft v{p.draftVersion} · test{" "}
                  {p.environments.test.version !== null ? `v${p.environments.test.version}` : "–"}
                </code>
                {p.configured && !run && p.environments.test.version !== p.draftVersion ? (
                  <Button variant="secondary" size="sm" onClick={() => pushToTest(productId)}>
                    Push to Test
                  </Button>
                ) : null}
                {run ? <Badge tone="primary">{run.phase}…</Badge> : null}
              </div>
            </div>

            <div className="mt-6 border-t border-line pt-4">
              <p className="text-[11px] font-[600] text-faint">INTEGRATION</p>
              <div className="mt-2.5 flex flex-col gap-1.5 font-mono text-[11px] text-muted">
                <p>{testKeyFor(p.id)}</p>
                <p>npm install @k-id/compliance-sdk</p>
                <p className="text-faint"># CI: k-id plan --manifest compliance.manifest.json</p>
              </div>
            </div>

            {recentReceipts.length > 0 ? (
              <div className="mt-6 border-t border-line pt-4">
                <p className="text-[11px] font-[600] text-faint">AUDIT TRAIL</p>
                <div className="mt-2.5 flex flex-col gap-1.5">
                  {recentReceipts.map((r) => (
                    <p key={r.id} className="truncate font-mono text-[10.5px] text-muted">
                      r{r.revision} {r.status === "confirmed" ? "✓" : "✗"} {r.tool}{" "}
                      <span className="text-faint">{r.summary}</span>
                    </p>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
          <p className="border-t border-line px-4 py-3 text-[10.5px] leading-relaxed text-faint">
            Commit the manifest to your repo; the same plan/apply runs in CI. No prompts, same
            receipts.
          </p>
        </aside>
      </div>
    </div>
  );
}
