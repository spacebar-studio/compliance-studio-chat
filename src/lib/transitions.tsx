/**
 * React orchestration for the transitions.dev snippets installed in app.css.
 * The CSS owns the tweens; these hooks/components only flip the documented
 * classes and attributes, keeping timing reads in sync with the :root values.
 */
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

const cssMs = (name: string, fallback: number) => {
  const v = parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue(name)
  );
  return Number.isFinite(v) ? v : fallback;
};

/* ---- Text states swap (04) ---- */
export function TextSwap({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(text);
  const entering = useRef(false);

  useEffect(() => {
    if (text === shown) return;
    const el = ref.current;
    if (!el) {
      setShown(text);
      return;
    }
    el.classList.add("is-exit");
    const t = setTimeout(() => {
      entering.current = true;
      setShown(text);
    }, cssMs("--text-swap-dur", 150));
    return () => clearTimeout(t);
  }, [text, shown]);

  useLayoutEffect(() => {
    if (!entering.current) return;
    entering.current = false;
    const el = ref.current;
    if (!el) return;
    el.classList.remove("is-exit");
    el.classList.add("is-enter-start");
    void el.offsetHeight; // force reflow so the next change transitions
    el.classList.remove("is-enter-start");
  }, [shown]);

  return (
    <span ref={ref} className={`t-text-swap ${className ?? ""}`}>
      {shown}
    </span>
  );
}

/* ---- Number pop-in (02) ---- */
export function Digits({ value, className }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(value);

  useLayoutEffect(() => {
    if (prev.current === value) return;
    prev.current = value;
    const el = ref.current;
    if (!el) return;
    el.classList.remove("is-animating");
    void el.offsetHeight; // force reflow so keyframes replay
    el.classList.add("is-animating");
  }, [value]);

  const chars = value.split("");
  return (
    <span ref={ref} className={`t-digit-group ${className ?? ""}`}>
      {chars.map((ch, i) => (
        <span
          key={`${i}-${ch}`}
          className="t-digit"
          data-stagger={
            i === chars.length - 2 ? "1" : i === chars.length - 1 ? "2" : undefined
          }
        >
          {ch}
        </span>
      ))}
    </span>
  );
}

/* ---- Success check (10) ---- */
export function SuccessCheck({
  show,
  size = 16,
  className,
}: {
  show: boolean;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={`t-success-check ${className ?? ""}`}
      data-state={show ? "in" : "out"}
      aria-hidden="true"
    >
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path
          d="M5 12.5l4.5 4.5L19 7.5"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

/* ---- Dropdown / Modal disclosure (05 / 06) ---- */
export function useDisclosure(closeDurVar: "--dropdown-close-dur" | "--modal-close-dur") {
  const [phase, setPhase] = useState<"closed" | "open" | "closing">("closed");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const open = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    setPhase("open");
  }, []);

  const close = useCallback(() => {
    setPhase((cur) => {
      if (cur !== "open") return cur;
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setPhase("closed"), cssMs(closeDurVar, 150));
      return "closing";
    });
  }, [closeDurVar]);

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  return {
    phase,
    isOpen: phase === "open",
    open,
    close,
    toggle: () => (phase === "open" ? close() : open()),
    stateClass: phase === "open" ? "is-open" : phase === "closing" ? "is-closing" : "",
  };
}

/* ---- Tabs sliding (16) ---- */
export function SlidingTabs<T extends string>({
  options,
  value,
  onChange,
  label,
  size = "md",
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  size?: "sm" | "md";
}) {
  const barRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const mounted = useRef(false);

  const moveTo = useCallback((tab: HTMLElement, animate: boolean) => {
    const pill = pillRef.current;
    if (!pill) return;
    if (!animate) {
      const prevTransition = pill.style.transition;
      pill.style.transition = "none";
      pill.style.transform = `translateX(${tab.offsetLeft}px)`;
      pill.style.width = `${tab.offsetWidth}px`;
      void pill.offsetWidth;
      pill.style.transition = prevTransition;
    } else {
      pill.style.transform = `translateX(${tab.offsetLeft}px)`;
      pill.style.width = `${tab.offsetWidth}px`;
    }
  }, []);

  useLayoutEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const active = bar.querySelector<HTMLElement>('[aria-selected="true"]');
    if (active) moveTo(active, mounted.current);
    mounted.current = true;
  }, [value, moveTo]);

  useEffect(() => {
    const onResize = () => {
      const bar = barRef.current;
      const active = bar?.querySelector<HTMLElement>('[aria-selected="true"]');
      if (active) moveTo(active, false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [moveTo]);

  // Roving arrow-key navigation with automatic activation, so the
  // segmented control works without a pointer.
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const idx = options.findIndex((o) => o.value === value);
    const next =
      e.key === "ArrowRight"
        ? options[(idx + 1) % options.length]
        : options[(idx - 1 + options.length) % options.length];
    onChange(next.value);
    const bar = barRef.current;
    requestAnimationFrame(() => {
      bar?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus();
    });
  };

  return (
    <div
      ref={barRef}
      className={`t-tabs ${size === "sm" ? "t-tabs--sm" : ""}`}
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
    >
      <span ref={pillRef} className="t-tabs-pill" aria-hidden="true" />
      {options.map((opt) => (
        <button
          key={opt.value}
          className={`t-tab font-[550] ${size === "sm" ? "text-[12px]" : "text-[13px]"}`}
          role="tab"
          aria-selected={value === opt.value}
          tabIndex={value === opt.value ? 0 : -1}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

/* ---- Skeleton loader and reveal (14) ---- */
export function SkeletonReveal({
  loading,
  skeleton,
  children,
  className,
}: {
  loading: boolean;
  skeleton: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const wasLoading = useRef(loading);

  // Replay path: revealed -> loading again must snap back without
  // animating the reverse, then pulse.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (loading && !wasLoading.current) {
      el.classList.add("is-resetting");
      el.classList.remove("is-revealed");
      void el.offsetWidth;
      el.classList.remove("is-resetting");
    }
    if (!loading) {
      el.classList.add("is-revealed");
    }
    wasLoading.current = loading;
  }, [loading]);

  return (
    <div ref={ref} className={`t-skel ${loading ? "" : "is-revealed"} ${className ?? ""}`}>
      <div className={`t-skel-skeleton ${loading ? "is-pulsing" : ""}`}>{skeleton}</div>
      <div className="t-skel-content">{children}</div>
    </div>
  );
}

/* ---- Shimmer text (15) ---- */
export function Shimmer({ text, className }: { text: string; className?: string }) {
  return (
    <span className={`t-shimmer ${className ?? ""}`} data-text={text}>
      {text}
    </span>
  );
}

/* ---- Error state shake (12) ---- */
export function useShake() {
  const ref = useRef<HTMLDivElement>(null);
  const shake = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.classList.remove("is-shaking");
    void el.offsetWidth; // force reflow so the shake replays
    el.classList.add("is-shaking");
    const total = cssMs("--shake-dur-a", 80) * 2 + cssMs("--shake-dur-b", 60) * 2;
    setTimeout(() => el.classList.remove("is-shaking"), total + 20);
  }, []);
  return { ref, shake };
}
