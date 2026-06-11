import { ArrowSquareOut, CaretRight, DeviceMobile } from "@phosphor-icons/react";
import { useStudio } from "../store";
import type { Product } from "../data/types";
import { Badge, Button, Tooltip } from "./primitives";
import { Digits, SuccessCheck, TextSwap } from "../lib/transitions";

function StageChip({
  name,
  version,
  tone,
  tip,
}: {
  name: string;
  version: number | null;
  tone: "neutral" | "primary" | "accent" | "success";
  tip: string;
}) {
  const tones = {
    neutral: "border-line text-muted",
    primary: "border-primary/35 bg-primary-soft/60 text-primary-strong",
    accent: "border-accent/40 bg-accent-soft/70 text-accent-deep",
    success: "border-success/35 bg-success-soft/70 text-success",
  };
  return (
    <Tooltip tip={tip}>
      <span
        tabIndex={0}
        className={`focusable inline-flex h-7 cursor-default items-center gap-1.5 rounded-full border px-2.5 text-[11.5px] font-[550] transition-colors duration-200 ${tones[tone]}`}
      >
        {name}
        <span className="font-mono text-[11px] font-[500]">
          {version === null ? (
            <span className="text-faint">-</span>
          ) : (
            <Digits value={`v${version}`} />
          )}
        </span>
      </span>
    </Tooltip>
  );
}

function statusText(p: Product, run: ReturnType<typeof useStudio.getState>["lifecycle"][string]) {
  if (run) {
    switch (run.phase) {
      case "saving":
        return "Saving draft";
      case "promoting":
        return run.target === "test" ? "Promoting to Test" : "Promoting to Review";
      case "confirming":
        return "Waiting for Compliance Studio";
      case "done":
        return run.target === "test"
          ? `Test confirmed at v${p.environments.test.version}`
          : "Submitted for LPR review";
    }
  }
  return "";
}

export function LifecycleBar() {
  const selectedId = useStudio((s) => s.selectedId);
  const p = useStudio((s) => s.products[s.selectedId]);
  const run = useStudio((s) => s.lifecycle[s.selectedId]);
  const pushToTest = useStudio((s) => s.pushToTest);
  const submitForReview = useStudio((s) => s.submitForReview);
  const simulateLprApproval = useStudio((s) => s.simulateLprApproval);
  const simulateDashboardPublish = useStudio((s) => s.simulateDashboardPublish);
  const previewOpen = useStudio((s) => s.previewOpen);
  const setPreviewOpen = useStudio((s) => s.setPreviewOpen);

  const testSynced = p.environments.test.version === p.draftVersion;
  const reviewSynced = p.environments.review.version === p.draftVersion;

  const status = statusText(p, run);

  let action: React.ReactNode = null;
  if (p.configured && !run) {
    if (!testSynced) {
      action = (
        <Button variant="primary" onClick={() => pushToTest(selectedId)}>
          Push to Test
        </Button>
      );
    } else if (p.reviewStatus === "pending") {
      action = (
        <span className="flex items-center gap-2">
          <Badge tone="accent">In LPR review</Badge>
          <button
            onClick={() => simulateLprApproval(selectedId)}
            className="pressable rounded-[6px] px-1.5 py-0.5 text-[11px] font-[550] text-muted underline decoration-line underline-offset-2 hover:text-ink"
          >
            Simulate approval (demo)
          </button>
        </span>
      );
    } else if (!reviewSynced) {
      action = (
        <Button variant="secondary" onClick={() => submitForReview(selectedId)}>
          Submit for Review
        </Button>
      );
    } else if (p.reviewStatus === "approved" && p.liveVersion === null) {
      action = (
        <span className="flex items-center gap-2.5">
          <span className="text-[12px] text-muted">Live publishing stays in the dashboard</span>
          <button
            onClick={() => simulateDashboardPublish(selectedId)}
            className="pressable rounded-[6px] px-1.5 py-0.5 text-[11px] font-[550] text-muted underline decoration-line underline-offset-2 hover:text-ink"
          >
            Simulate publish (demo)
          </button>
          <a
            href="https://compliance.k-id.com"
            target="_blank"
            rel="noreferrer"
            className="pressable inline-flex h-8.5 items-center gap-1.5 rounded-ctl border border-line bg-bg px-3.5 text-[13px] font-[550] text-ink hover:bg-surface"
          >
            Open k-ID dashboard
            <ArrowSquareOut size={13} weight="bold" />
          </a>
        </span>
      );
    }
  } else if (run) {
    action = (
      <Button variant="primary" disabled>
        {run.target === "test" ? "Push to Test" : "Submit for Review"}
      </Button>
    );
  }

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-line bg-bg px-5">
      <div className="min-w-0 leading-tight">
        <h1 className="truncate text-[15px] font-[650] tracking-[-0.01em]">{p.config.name}</h1>
        {p.config.category ? (
          <p className="truncate text-[12px] text-muted">{p.config.category}</p>
        ) : null}
      </div>

      <div className="flex items-center gap-3">
        {p.configured ? (
          <div className="hidden items-center gap-1 md:flex" aria-label="Lifecycle">
            <StageChip
              name="Draft"
              version={p.draftVersion || null}
              tone="neutral"
              tip="Every confirmed write moves the draft version"
            />
            <CaretRight size={11} className="text-faint" aria-hidden />
            <StageChip
              name="Test"
              version={p.environments.test.version}
              tone={testSynced ? "primary" : "neutral"}
              tip={
                testSynced
                  ? "Test matches your draft"
                  : p.environments.test.version
                    ? "Test is behind your draft"
                    : "Nothing pushed to Test yet"
              }
            />
            <CaretRight size={11} className="text-faint" aria-hidden />
            <StageChip
              name="Review"
              version={p.environments.review.version}
              tone={p.reviewStatus === "pending" ? "accent" : p.reviewStatus === "approved" ? "success" : "neutral"}
              tip={
                p.reviewStatus === "pending"
                  ? "An LPR is reviewing this version"
                  : p.reviewStatus === "approved"
                    ? "Approved by LPR review"
                    : "LPR reviews before anything can go Live"
              }
            />
            <CaretRight size={11} className="text-faint" aria-hidden />
            <StageChip
              name="Live"
              version={p.liveVersion}
              tone={p.liveVersion !== null ? "success" : "neutral"}
              tip="Publishing to Live happens in the k-ID dashboard, never from this portal"
            />
          </div>
        ) : null}

        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex items-center gap-1.5 text-[12px] font-[500] text-muted" role="status">
            <SuccessCheck show={run?.phase === "done"} size={14} className="text-success" />
            <TextSwap text={status} />
          </span>
          {action}
          <button
            onClick={() => setPreviewOpen(!previewOpen)}
            className="pressable flex h-8.5 w-8.5 items-center justify-center rounded-ctl border border-line text-muted hover:bg-surface hover:text-ink xl:hidden"
            aria-label={previewOpen ? "Hide preview" : "Show preview"}
          >
            <DeviceMobile size={16} />
          </button>
        </div>
      </div>
    </header>
  );
}
