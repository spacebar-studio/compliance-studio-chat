import { useEffect, useState } from "react";
import { ArrowCounterClockwise, Plus, ShieldCheck, SquaresFour } from "@phosphor-icons/react";
import { useStudio } from "../store";
import type { Product } from "../data/types";
import { EXPLORATIONS_ENABLED } from "../lib/flags";
import { Tooltip } from "./primitives";

export const UI_VERSIONS = [
  { id: "v1", name: "Studio", desc: "Chat, inspector, and live preview" },
  { id: "v2", name: "Workbench", desc: "Chat dock + build, configure, preview" },
  { id: "v25", name: "Workbench 2.5", desc: "Chat playground + editable record" },
  { id: "v3", name: "Agent", desc: "The studio inside your own agent" },
  { id: "v4", name: "Manifest", desc: "Config as code: edit, plan, apply" },
] as const;

/** Switch between product-experience explorations; state carries over. */
function VersionSwitcher() {
  const uiVersion = useStudio((s) => s.uiVersion);
  const setUiVersion = useStudio((s) => s.setUiVersion);
  const active = UI_VERSIONS.find((v) => v.id === uiVersion) ?? UI_VERSIONS[0];

  return (
    <div className="mx-2 mb-1 rounded-panel border border-line bg-surface-2/40 p-2.5">
      <p className="px-0.5 text-[11px] font-[550] text-muted">Explorations</p>
      <div className="mt-2 flex gap-1" role="group" aria-label="Product experience version">
        {UI_VERSIONS.map((v) => (
          <Tooltip key={v.id} tip={v.name} className="flex-1">
            <button
              onClick={() => setUiVersion(v.id)}
              aria-pressed={uiVersion === v.id}
              aria-label={`${v.id} · ${v.name}`}
              className={`pressable w-full rounded-[7px] py-1.5 text-[11.5px] font-[600] transition-colors duration-150 ${
                uiVersion === v.id
                  ? "bg-primary-soft text-primary-strong"
                  : "text-faint hover:bg-surface-2 hover:text-muted"
              }`}
            >
              {v.id === "v25" ? "v2.5" : v.id}
            </button>
          </Tooltip>
        ))}
      </div>
      <p className="mt-2 px-0.5 text-[10.5px] leading-snug text-faint">
        {active.name} — {active.desc.toLowerCase()}
      </p>
    </div>
  );
}

/** Two-step reset: arms on first press, auto-disarms, reloads on confirm. */
function ResetButton() {
  const [arming, setArming] = useState(false);

  useEffect(() => {
    if (!arming) return;
    const t = setTimeout(() => setArming(false), 3500);
    return () => clearTimeout(t);
  }, [arming]);

  const onClick = () => {
    if (!arming) {
      setArming(true);
      return;
    }
    sessionStorage.removeItem("cs-welcomed");
    sessionStorage.removeItem("cs-mode");
    sessionStorage.removeItem("cs-ui-version");
    location.reload();
  };

  return (
    <button
      onClick={onClick}
      className={`pressable mx-2 flex items-center justify-center gap-1.5 rounded-ctl px-2 py-1.5 text-[11.5px] font-[550] transition-colors duration-150 ${
        arming
          ? "bg-danger-soft text-danger"
          : "text-faint hover:bg-surface-2/60 hover:text-muted"
      }`}
    >
      <ArrowCounterClockwise size={12} weight="bold" />
      {arming ? "Press again to reset everything" : "Reset demo"}
    </button>
  );
}

export function stageLabel(p: Product): { text: string; className: string; dot: string } {
  if (!p.configured) return { text: "Setting up", className: "text-faint", dot: "bg-faint/60" };
  if (p.liveVersion !== null) return { text: "Live", className: "text-success", dot: "bg-success" };
  if (p.reviewStatus === "pending")
    return { text: "In review", className: "text-accent-deep", dot: "bg-accent" };
  if (p.reviewStatus === "approved")
    return { text: "Approved", className: "text-success", dot: "bg-success" };
  if (p.environments.test.version !== null)
    return { text: "Test", className: "text-primary-strong", dot: "bg-primary" };
  return { text: "Draft", className: "text-muted", dot: "bg-faint/60" };
}

export function Sidebar() {
  const order = useStudio((s) => s.order);
  const products = useStudio((s) => s.products);
  const selectedId = useStudio((s) => s.selectedId);
  const view = useStudio((s) => s.view);
  const plan = useStudio((s) => s.plan);
  const select = useStudio((s) => s.select);
  const setView = useStudio((s) => s.setView);
  const newProduct = useStudio((s) => s.newProduct);

  return (
    <aside className="flex h-full w-60 shrink-0 flex-col border-r border-line bg-surface">
      <div className="flex items-center gap-2.5 px-4 pt-4 pb-5">
        <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-primary text-primary-ink">
          <ShieldCheck size={16} weight="bold" />
        </span>
        <div className="leading-tight">
          <p className="text-[13.5px] font-[650] tracking-[-0.01em]">Compliance Studio</p>
          <p className="text-[11px] text-muted">k-ID developer portal</p>
        </div>
      </div>

      <div className="flex items-center justify-between px-4 pb-1.5">
        <Tooltip tip="See all products">
          <button
            onClick={() => setView("products")}
            aria-current={view === "products" ? "page" : undefined}
            className={`pressable -mx-1 flex items-center gap-1.5 rounded-[6px] px-1 py-0.5 text-[11.5px] font-[550] transition-colors duration-150 ${
              view === "products" ? "text-ink" : "text-muted hover:text-ink"
            }`}
          >
            <SquaresFour size={11} weight="bold" />
            Products
          </button>
        </Tooltip>
        <Tooltip tip="New product">
          <button
            onClick={newProduct}
            className="pressable flex h-5.5 w-5.5 items-center justify-center rounded-[6px] text-muted hover:bg-surface-2 hover:text-ink"
            aria-label="New product"
          >
            <Plus size={13} weight="bold" />
          </button>
        </Tooltip>
      </div>

      <nav className="flex-1 overflow-y-auto pane-scroll px-2" aria-label="Products">
        <ul className="flex flex-col gap-0.5">
          {order.map((id) => {
            const p = products[id];
            const stage = stageLabel(p);
            const active = id === selectedId && view !== "plan" && view !== "products";
            return (
              <li key={id}>
                <button
                  onClick={() => {
                    select(id);
                    if (view === "plan" || view === "products") setView("build");
                  }}
                  aria-current={active ? "true" : undefined}
                  className={`pressable flex w-full items-center justify-between rounded-ctl px-2 py-1.5 text-left transition-colors duration-150 ${
                    active ? "bg-surface-2 shadow-[0_1px_2px_rgb(0_0_0_/_0.3)]" : "hover:bg-surface-2/60"
                  }`}
                >
                  <span className={`truncate text-[13px] ${active ? "font-[600] text-ink" : "font-[500] text-ink/90"}`}>
                    {p.config.name}
                  </span>
                  <span
                    className={`ml-2 flex shrink-0 items-center gap-1.5 text-[11px] font-[550] ${stage.className}`}
                  >
                    <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${stage.dot}`} />
                    {stage.text}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {EXPLORATIONS_ENABLED ? <VersionSwitcher /> : null}
      <ResetButton />

      <button
        onClick={() => setView("plan")}
        aria-current={view === "plan" ? "true" : undefined}
        className={`pressable m-2 mt-1.5 rounded-panel border p-3 text-left transition-colors duration-150 ${
          view === "plan" ? "border-line-strong bg-surface-2" : "border-line bg-surface-2/50 hover:bg-surface-2"
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-[12.5px] font-[600]">
            {plan.tier === "sandbox" ? "Sandbox plan" : "Concierge plan"}
          </span>
          <span className="text-[11px] font-[550] text-muted">
            {plan.tier === "sandbox" ? "Free" : "Self-serve"}
          </span>
        </div>
        <p className="mt-1 text-[12px] text-muted">
          {plan.subscriptionsUsed} of {plan.subscriptionsTotal} live subscriptions used
        </p>
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-2">
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-300"
            style={{ width: `${(plan.subscriptionsUsed / Math.max(plan.subscriptionsTotal, 1)) * 100}%` }}
          />
        </div>
      </button>
    </aside>
  );
}
