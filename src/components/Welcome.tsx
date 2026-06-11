import { useEffect, useState } from "react";
import { ShieldCheck } from "@phosphor-icons/react";

export type WelcomeChoice = "fresh" | "returning";

/**
 * First-run cover for the hosted demo. Two paths: start a first product
 * in an empty workspace, or step into a seeded team mid-flight. The
 * texts-reveal stagger carries the entrance, then the whole cover fades
 * and the studio is already underneath.
 */
export function WelcomeOverlay({ onEnter }: { onEnter: (choice: WelcomeChoice) => void }) {
  const [shown, setShown] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  const enter = (choice: WelcomeChoice) => {
    if (leaving) return;
    setLeaving(true);
    setTimeout(() => onEnter(choice), 300);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") enter("returning");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div
      className={`fixed inset-0 z-(--z-modal) flex flex-col items-center justify-center bg-bg px-8 transition-opacity duration-300 motion-reduce:transition-none ${
        leaving ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
      role="dialog"
      aria-label="Welcome to Compliance Studio"
    >
      {/* Brand bloom, a touch stronger than the app canvas */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/3 h-[640px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/[0.05] blur-[160px]"
      />

      <div className={`t-stagger relative max-w-[620px] text-center ${shown ? "is-shown" : ""}`}>
        <span className="t-stagger-line t-stagger-line--1">
          <span className="mx-auto mb-9 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-ink">
            <ShieldCheck size={24} weight="bold" />
          </span>
        </span>

        <h1 className="t-stagger-line t-stagger-line--2 text-[clamp(2.1rem,5vw,3.1rem)] font-[700] leading-[1.04] tracking-[-0.035em]">
          Describe your product.
          <br />
          <span className="text-muted">The setup writes itself.</span>
        </h1>

        <p className="t-stagger-line t-stagger-line--3 mx-auto mt-6 max-w-[46ch] text-[14.5px] leading-relaxed text-muted">
          A plain-language brief becomes a real k-ID configuration: age gates, guardian consent,
          and per-market rules. Every write lands as a receipt you can inspect, and nothing goes
          live without a human.
        </p>

        <span className="t-stagger-line t-stagger-line--4">
          <span className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
            <button
              autoFocus
              onClick={() => enter("fresh")}
              className="pressable inline-flex h-11 items-center rounded-full bg-ink px-7 text-[14px] font-[650] text-bg transition-shadow duration-200 hover:shadow-[0_0_40px_rgb(255_255_255_/_0.12)]"
            >
              Start your first product
            </button>
            <button
              onClick={() => enter("returning")}
              className="pressable inline-flex h-11 items-center gap-2 rounded-full border border-line-strong px-6 text-[14px] font-[600] text-muted transition-colors duration-150 hover:border-primary/50 hover:text-ink"
            >
              Continue as Acme Games
              <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10.5px] font-[600] text-faint">
                4 products
              </span>
            </button>
          </span>
          <p className="mt-7 text-[11.5px] text-faint">
            A working demo with simulated writes either way. Not legal advice.
          </p>
        </span>
      </div>
    </div>
  );
}
