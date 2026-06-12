import { useEffect, useState } from "react";
import { useStudio } from "./store";
import { Sidebar, UI_VERSIONS } from "./components/Sidebar";
import { LifecycleBar } from "./components/LifecycleBar";
import { BuildPane } from "./components/BuildPane";
import { InspectorPane } from "./components/InspectorPane";
import { PreviewPane } from "./components/PreviewPane";
import { PlanPane, UpgradeModal } from "./components/PlanPane";
import { ProductsPane } from "./components/ProductsPane";
import { WorkbenchExperience } from "./components/WorkbenchExperience";
import { AgentExperience } from "./components/AgentExperience";
import { Workbench25Experience } from "./components/Workbench25Experience";
import { ManifestExperience } from "./components/ManifestExperience";
import { WelcomeOverlay } from "./components/Welcome";
import { Tooltip } from "./components/primitives";
import { EXPLORATIONS_ENABLED } from "./lib/flags";
import { SlidingTabs } from "./lib/transitions";

export default function App() {
  const view = useStudio((s) => s.view);
  const setView = useStudio((s) => s.setView);
  const previewOpen = useStudio((s) => s.previewOpen);
  const setPreviewOpen = useStudio((s) => s.setPreviewOpen);
  const startFresh = useStudio((s) => s.startFresh);
  const storedUiVersion = useStudio((s) => s.uiVersion);
  const uiVersion = EXPLORATIONS_ENABLED ? storedUiVersion : "v1";
  const [welcome, setWelcome] = useState(() => !sessionStorage.getItem("cs-welcomed"));

  // The narrow-viewport preview overlay closes on Escape like any surface.
  useEffect(() => {
    if (!previewOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreviewOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [previewOpen, setPreviewOpen]);

  return (
    <div className="flex h-full overflow-hidden text-ink">
      {uiVersion === "v2" ? (
        <WorkbenchExperience />
      ) : uiVersion === "v25" ? (
        <Workbench25Experience />
      ) : uiVersion === "v3" ? (
        <AgentExperience />
      ) : uiVersion === "v4" ? (
        <ManifestExperience />
      ) : (
        <>
          <Sidebar />

          <div className="flex min-w-0 flex-1 flex-col">
            {view === "plan" ? (
              <PlanPane />
            ) : view === "products" ? (
              <ProductsPane />
            ) : (
              <>
                <LifecycleBar />
                <div className="flex min-h-0 flex-1">
                  <main className="flex min-w-0 flex-1 flex-col">
                    <div className="flex h-12 shrink-0 items-center border-b border-line px-5">
                      <SlidingTabs
                        label="Workspace view"
                        options={[
                          { value: "build", label: "Build" },
                          { value: "configure", label: "Configure" },
                        ]}
                        value={view}
                        onChange={(v) => setView(v)}
                      />
                    </div>
                    <div className="min-h-0 flex-1">
                      {view === "build" ? <BuildPane /> : <InspectorPane />}
                    </div>
                  </main>

                  <div className="hidden xl:flex">
                    <PreviewPane />
                  </div>
                </div>
              </>
            )}
          </div>
        </>
      )}

      {/* Preview overlay for narrow viewports */}
      {uiVersion === "v1" && previewOpen ? (
        <div className="fixed inset-0 z-(--z-modal-backdrop) flex justify-end xl:hidden">
          <div
            aria-hidden
            onClick={() => setPreviewOpen(false)}
            className="absolute inset-0 bg-black/60"
          />
          <PreviewOverlayPanel />
        </div>
      ) : null}

      {uiVersion !== "v1" ? <FloatingVersionPill /> : null}

      <UpgradeModal />

      {welcome ? (
        <WelcomeOverlay
          onEnter={(choice) => {
            sessionStorage.setItem("cs-welcomed", "1");
            sessionStorage.setItem("cs-mode", choice);
            if (choice === "fresh") startFresh();
            setWelcome(false);
          }}
        />
      ) : null}
    </div>
  );
}

/** The way back home from the v2/v3 explorations. */
function FloatingVersionPill() {
  const uiVersion = useStudio((s) => s.uiVersion);
  const setUiVersion = useStudio((s) => s.setUiVersion);
  return (
    <div
      className="fixed bottom-4 right-4 z-(--z-dropdown) flex items-center gap-0.5 rounded-full border border-line bg-surface p-1 shadow-[0_12px_32px_-12px_rgb(0_0_0_/_0.7)]"
      role="group"
      aria-label="Product experience version"
    >
      {UI_VERSIONS.map((v) => (
        <Tooltip key={v.id} tip={v.name}>
          <button
            onClick={() => setUiVersion(v.id)}
            aria-pressed={uiVersion === v.id}
            aria-label={`${v.id} · ${v.name}`}
            className={`pressable rounded-full px-2.5 py-1 text-[11.5px] font-[600] transition-colors duration-150 ${
              uiVersion === v.id
                ? "bg-primary-soft text-primary-strong"
                : "text-faint hover:text-muted"
            }`}
          >
            {v.id === "v25" ? "v2.5" : v.id}
          </button>
        </Tooltip>
      ))}
    </div>
  );
}

/** Mounts closed, then opens on the next frame so the slide plays. */
function PreviewOverlayPanel() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const raf = requestAnimationFrame(() => setOpen(true));
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className="t-panel-slide relative h-full" data-axis="x" data-open={open}>
      <PreviewPane overlay />
    </div>
  );
}
