import { useEffect, useRef, useState } from "react";
import { Check, X } from "@phosphor-icons/react";
import { useStudio } from "../store";
import { Badge, Button, SectionHeading } from "./primitives";
import { SuccessCheck } from "../lib/transitions";

export function PlanPane() {
  const plan = useStudio((s) => s.plan);
  const products = useStudio((s) => s.products);
  const order = useStudio((s) => s.order);
  const setUpgradeOpen = useStudio((s) => s.setUpgradeOpen);

  const consumers = order
    .map((id) => products[id])
    .filter((p) => p.consumesSubscription)
    .map((p) => ({
      name: p.config.name,
      status: p.liveVersion !== null ? "Live" : p.reviewStatus === "pending" ? "In review" : "Reserved",
    }));

  const slotsFree = plan.subscriptionsTotal - plan.subscriptionsUsed;

  return (
    <div className="pane-scroll h-full overflow-y-auto px-6 py-8">
      <div className="mx-auto max-w-[660px]">
        <SectionHeading>Plan</SectionHeading>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">
          Building and testing are free. You pay once, per product, at the moment it goes Live.
        </p>

        <section className="mt-6 rounded-panel border border-line p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-[14px] font-[650]">
              {plan.tier === "sandbox" ? "Sandbox" : "Concierge"}
            </h3>
            <Badge tone="primary">Current plan</Badge>
          </div>
          <p className="mt-1 text-[13px] text-muted">
            {plan.tier === "sandbox"
              ? "Free. No card on file."
              : "Self-serve, billed per live product."}
          </p>
          <ul className="mt-4 flex flex-col gap-2">
            {[
              "Unlimited draft products with the Studio Assistant",
              "neimo-grounded baselines and market overrides",
              "Test environment, live preview, and LPR review queue",
            ].map((line) => (
              <li key={line} className="flex items-start gap-2 text-[13px]">
                <Check size={14} weight="bold" className="mt-0.5 shrink-0 text-success" />
                {line}
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-5 rounded-panel border border-line p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[14px] font-[650]">Product subscriptions</h3>
            <p className="text-[12.5px] font-[550] text-muted">
              {plan.subscriptionsUsed} of {plan.subscriptionsTotal} used
              {slotsFree > 0 ? ` · ${slotsFree} available` : ""}
            </p>
          </div>
          <p className="mt-1 max-w-[58ch] text-[13px] leading-relaxed text-muted">
            Going Live consumes one subscription per product. It covers the live age gate,
            guardian consent flows, and ongoing jurisdiction updates from neimo.
          </p>

          {consumers.length > 0 ? (
            <div className="mt-4 flex flex-col divide-y divide-line/70 rounded-[10px] border border-line">
              {consumers.map((c) => (
                <div key={c.name} className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-[13px] font-[550]">{c.name}</span>
                  <span
                    className={`text-[12px] font-[550] ${
                      c.status === "Live" ? "text-success" : "text-accent-deep"
                    }`}
                  >
                    {c.status}
                  </span>
                </div>
              ))}
            </div>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[13px]">
              <span className="font-[650]">$249</span>
              <span className="text-muted"> per live product, monthly</span>
              <Badge tone="neutral" className="ml-2">
                Placeholder pricing
              </Badge>
            </p>
            <Button variant="primary" onClick={() => setUpgradeOpen(true)}>
              Acquire subscription
            </Button>
          </div>
        </section>

        <section className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-panel border border-line p-5">
          <div>
            <h3 className="text-[14px] font-[650]">Enterprise</h3>
            <p className="mt-1 max-w-[52ch] text-[13px] leading-relaxed text-muted">
              Large portfolios, contractual LPR-authored setup, and custom terms stay sales-led.
            </p>
          </div>
          <a
            href="mailto:sales@k-id.com"
            className="pressable inline-flex h-8.5 items-center rounded-ctl border border-line bg-bg px-3.5 text-[13px] font-[550] hover:bg-surface"
          >
            Talk to sales
          </a>
        </section>
      </div>
    </div>
  );
}

export function UpgradeModal() {
  const open = useStudio((s) => s.upgradeOpen);
  const setOpen = useStudio((s) => s.setUpgradeOpen);
  const acquireSubscription = useStudio((s) => s.acquireSubscription);
  const [shown, setShown] = useState(false);
  const [closing, setClosing] = useState(false);
  const [step, setStep] = useState<"offer" | "processing" | "done">("offer");
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setStep("offer");
      const raf = requestAnimationFrame(() => {
        setShown(true);
        panelRef.current?.focus();
      });
      return () => cancelAnimationFrame(raf);
    }
    setShown(false);
  }, [open]);

  const close = () => {
    if (step === "processing") return;
    setClosing(true);
    setTimeout(() => {
      setClosing(false);
      setOpen(false);
    }, 160);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const checkout = async () => {
    setStep("processing");
    await new Promise((r) => setTimeout(r, 1100));
    setStep("done");
    setTimeout(() => {
      acquireSubscription();
    }, 1400);
  };

  if (!open && !closing) return null;

  return (
    <div className="fixed inset-0 z-(--z-modal-backdrop) flex items-center justify-center p-6">
      <div
        onClick={close}
        aria-hidden
        className={`absolute inset-0 bg-black/60 transition-opacity duration-200 motion-reduce:transition-none ${
          shown && !closing ? "opacity-100" : "opacity-0"
        }`}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Acquire a product subscription"
        tabIndex={-1}
        className={`t-modal relative z-(--z-modal) w-full max-w-[420px] rounded-panel border border-line-strong bg-surface p-6 shadow-[0_32px_80px_-24px_rgb(0_0_0_/_0.8)] outline-none ${
          shown && !closing ? "is-open" : closing ? "is-closing" : ""
        }`}
      >
        {step === "done" ? (
          <div className="flex flex-col items-center py-6 text-center">
            <SuccessCheck show size={36} className="text-success" />
            <p className="mt-3 text-[15px] font-[650]">Subscription added</p>
            <p className="mt-1 text-[13px] text-muted">
              You can take one more product Live after LPR review.
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-[16px] font-[650] tracking-[-0.01em]">
                Acquire a product subscription
              </h2>
              <button
                onClick={close}
                aria-label="Close"
                className="pressable -m-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-muted hover:bg-surface hover:text-ink"
              >
                <X size={14} weight="bold" />
              </button>
            </div>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">
              One subscription takes one product Live after LPR review. Building and pushing to
              Test stay free, with or without it.
            </p>
            <div className="mt-4 flex items-baseline justify-between rounded-[10px] bg-surface px-4 py-3">
              <span className="text-[13px] font-[550]">Per live product</span>
              <span className="text-[15px] font-[650]">
                $249<span className="text-[12px] font-[450] text-muted">/month</span>
              </span>
            </div>
            <Button
              variant="primary"
              className="mt-4 w-full"
              onClick={checkout}
              disabled={step === "processing"}
            >
              {step === "processing" ? "Processing…" : "Acquire subscription"}
            </Button>
            <p className="mt-3 text-center text-[11px] leading-relaxed text-faint">
              Demo checkout: billing is mocked in this prototype and nothing is charged. Pricing
              is a placeholder pending validation.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
