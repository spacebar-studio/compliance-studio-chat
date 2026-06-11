import { useEffect, useState } from "react";
import { useStudio } from "./store";
import { Sidebar } from "./components/Sidebar";
import { LifecycleBar } from "./components/LifecycleBar";
import { BuildPane } from "./components/BuildPane";
import { InspectorPane } from "./components/InspectorPane";
import { PreviewPane } from "./components/PreviewPane";
import { PlanPane, UpgradeModal } from "./components/PlanPane";
import { ProductsPane } from "./components/ProductsPane";
import { WelcomeOverlay } from "./components/Welcome";
import { SlidingTabs } from "./lib/transitions";

export default function App() {
  const view = useStudio((s) => s.view);
  const setView = useStudio((s) => s.setView);
  const previewOpen = useStudio((s) => s.previewOpen);
  const setPreviewOpen = useStudio((s) => s.setPreviewOpen);
  const startFresh = useStudio((s) => s.startFresh);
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

      {/* Preview overlay for narrow viewports */}
      {previewOpen ? (
        <div className="fixed inset-0 z-(--z-modal-backdrop) flex justify-end xl:hidden">
          <div
            aria-hidden
            onClick={() => setPreviewOpen(false)}
            className="absolute inset-0 bg-black/60"
          />
          <PreviewOverlayPanel />
        </div>
      ) : null}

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
