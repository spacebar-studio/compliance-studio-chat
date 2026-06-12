import { useState } from "react";
import { PencilSimple } from "@phosphor-icons/react";
import { useStudio } from "../store";
import { stageLabel } from "./Sidebar";
import { BuildTab, ChatDock, ConfigureTab, PreviewTab } from "./WorkbenchExperience";
import { Button, Select, Tooltip } from "./primitives";
import { Digits, SlidingTabs, SuccessCheck, TextSwap } from "../lib/transitions";

/**
 * Exploration v2.5 — Workbench, recombined. Build IS the conversation
 * (a full-width chat playground); Configure is the single record of
 * everything — read-only until Edit unlocks every attribute in place.
 */

type Tab = "build" | "configure" | "preview";

export function Workbench25Experience() {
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
  const [tab, setTab] = useState<Tab>("build");
  const [editMode, setEditMode] = useState(false);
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
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[16px] border border-line bg-surface/30 shadow-[0_24px_64px_-32px_rgb(0_0_0_/_0.8)]">
        <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-line px-4">
          <div className="flex items-center gap-2.5">
            <Select aria-label="Product" value={productId} onChange={(e) => select(e.target.value)} className="w-44">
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
            <SlidingTabs
              label="Workbench tab"
              options={[
                { value: "build", label: "Build" },
                { value: "configure", label: "Configure" },
                { value: "preview", label: "Preview" },
              ]}
              value={tab}
              onChange={(v) => {
                setTab(v);
                if (v !== "configure") setEditMode(false);
              }}
            />
          </div>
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
            {tab === "configure" && p.configured ? (
              <Button
                size="sm"
                variant={editMode ? "secondary" : "primary"}
                onClick={() => {
                  if (editMode) discardEdits(productId);
                  setEditMode(!editMode);
                }}
              >
                {editMode ? "Done" : (
                  <>
                    <PencilSimple size={12} weight="bold" />
                    Edit
                  </>
                )}
              </Button>
            ) : null}
            {p.configured && !run && !testSynced ? (
              <Button variant="primary" size="sm" onClick={() => pushToTest(productId)}>
                Push to Test
              </Button>
            ) : p.configured && !run && testSynced && p.reviewStatus === "none" ? (
              <Button variant="secondary" size="sm" onClick={() => submitForReview(productId)}>
                Submit for Review
              </Button>
            ) : null}
          </div>
        </div>

        <div className="relative min-h-0 flex-1">
          <div key={`${tab}-${editMode}`} className="swap-in h-full">
            {tab === "build" ? (
              <div className="mx-auto flex h-full max-w-[760px] flex-col">
                <ChatDock productId={productId} />
              </div>
            ) : tab === "configure" ? (
              editMode ? (
                <BuildTab productId={productId} />
              ) : (
                <ConfigureTab productId={productId} />
              )
            ) : (
              <PreviewTab productId={productId} />
            )}
          </div>

          {/* Save bar for edit-mode changes */}
          <div
            className={`pointer-events-none absolute inset-x-0 bottom-0 flex justify-center px-6 pb-4 transition-[opacity,transform] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${
              isDirty && editMode ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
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
                    setEditMode(false);
                  }}
                >
                  {saving ? "Saving…" : "Save changes"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <p className="pt-2 text-center text-[10.5px] text-faint">
        Workbench 2.5 — build by conversation, configure as one record: read-only until you Edit
      </p>
    </div>
  );
}
