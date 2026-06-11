import { Plus } from "@phosphor-icons/react";
import { useStudio } from "../store";
import type { Product } from "../data/types";
import { JURISDICTIONS } from "../data/jurisdictions";
import { Badge, SectionHeading } from "./primitives";
import { stageLabel } from "./Sidebar";

/* Deterministic brand-adjacent tile color per product, so logos stay
   stable across renders without storing anything. */
const TILE_COLORS = ["#7C5CFC", "#22D3EE", "#34D399", "#F472B6", "#FBBF24", "#60A5FA"];

function tileGradient(id: string): string {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const c = TILE_COLORS[h % TILE_COLORS.length];
  return `linear-gradient(135deg, ${c}, color-mix(in oklab, ${c} 55%, #06050f))`;
}

function timeAgo(iso: string | null): string {
  if (!iso) return "";
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

function ProductCard({ p, onOpen }: { p: Product; onOpen: () => void }) {
  const stage = stageLabel(p);
  const test = p.environments.test;

  return (
    <button
      onClick={onOpen}
      className="rise-in pressable flex flex-col rounded-panel border border-line bg-surface/50 p-5 text-left transition-colors duration-150 hover:border-line-strong hover:bg-surface"
    >
      <div className="flex w-full items-start justify-between gap-3">
        <span
          aria-hidden
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] text-[17px] font-[650] text-white shadow-[0_8px_24px_-8px_rgb(0_0_0_/_0.6)]"
          style={{ background: tileGradient(p.id) }}
        >
          {p.config.name.charAt(0).toUpperCase()}
        </span>
        <span className={`flex shrink-0 items-center gap-1.5 text-[11.5px] font-[550] ${stage.className}`}>
          <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${stage.dot}`} />
          {stage.text}
        </span>
      </div>

      <p className="mt-3.5 text-[14.5px] font-[650] tracking-[-0.01em]">{p.config.name}</p>
      <p className="mt-0.5 truncate text-[12px] text-muted">
        {p.config.category || "No configuration yet"}
      </p>

      {p.configured ? (
        <>
          <div className="mt-4 flex w-full items-center justify-between gap-3 border-t border-line/60 pt-3.5">
            <span className="font-mono text-[11.5px] text-muted">
              v{p.draftVersion} · r{p.serverRevision}
            </span>
            <span className="text-[13px] tracking-[0.1em]" aria-label="Launch markets">
              {p.config.jurisdictions.map((j) => JURISDICTIONS[j.code].flag).join("")}
            </span>
          </div>
          <div className="mt-2.5 flex w-full flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-faint">
            <span>
              {p.config.permissions.length} permission{p.config.permissions.length === 1 ? "" : "s"}
            </span>
            <span aria-hidden>·</span>
            <span>
              {p.config.baseline.ageAssurance === "verified" ? "Verified age" : "Declared age"}
            </span>
            {test.pushedAt ? (
              <>
                <span aria-hidden>·</span>
                <span>Pushed {timeAgo(test.pushedAt)}</span>
              </>
            ) : null}
            {p.consumesSubscription ? (
              <Badge tone="primary" className="ml-auto">
                Subscription
              </Badge>
            ) : null}
          </div>
        </>
      ) : (
        <p className="mt-4 w-full border-t border-line/60 pt-3.5 text-[11.5px] leading-relaxed text-faint">
          Describe it in Build and the assistant drafts the whole setup.
        </p>
      )}
    </button>
  );
}

export function ProductsPane() {
  const order = useStudio((s) => s.order);
  const products = useStudio((s) => s.products);
  const select = useStudio((s) => s.select);
  const setView = useStudio((s) => s.setView);
  const newProduct = useStudio((s) => s.newProduct);

  const live = order.filter((id) => products[id].liveVersion !== null).length;
  const inReview = order.filter((id) => products[id].reviewStatus === "pending").length;

  return (
    <div className="pane-scroll h-full overflow-y-auto px-6 py-8">
      <div className="mx-auto max-w-[980px]">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <SectionHeading>Products</SectionHeading>
            <p className="mt-1 text-[13px] leading-relaxed text-muted">
              Everything in your workspace: {order.length} product{order.length === 1 ? "" : "s"}
              {live > 0 ? `, ${live} live` : ""}
              {inReview > 0 ? `, ${inReview} in review` : ""}.
            </p>
          </div>
        </div>

        <div className="stagger-children mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {order.map((id) => (
            <ProductCard
              key={id}
              p={products[id]}
              onOpen={() => {
                select(id);
                setView("build");
              }}
            />
          ))}

          <button
            onClick={newProduct}
            className="rise-in pressable flex min-h-[176px] flex-col items-center justify-center gap-2.5 rounded-panel border border-dashed border-line-strong p-5 text-muted transition-colors duration-150 hover:border-primary/50 hover:bg-primary-soft/40 hover:text-ink"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-2">
              <Plus size={15} weight="bold" />
            </span>
            <span className="text-[13px] font-[600]">New product</span>
            <span className="max-w-[24ch] text-center text-[11.5px] leading-relaxed text-faint">
              Describe it and the assistant configures it
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
