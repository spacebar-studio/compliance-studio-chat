import { cloneElement, useId } from "react";
import type { ButtonHTMLAttributes, ReactElement, ReactNode, SelectHTMLAttributes } from "react";
import { CaretDown } from "@phosphor-icons/react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

const buttonStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-primary-ink hover:bg-primary-strong disabled:bg-primary/45 disabled:cursor-not-allowed",
  secondary:
    "border border-line bg-bg text-ink hover:bg-surface hover:border-line-strong disabled:text-faint disabled:hover:bg-bg disabled:cursor-not-allowed",
  ghost: "text-muted hover:bg-surface hover:text-ink disabled:text-faint disabled:cursor-not-allowed",
  danger: "bg-danger text-primary-ink hover:opacity-92 disabled:opacity-50",
};

export function Button({
  variant = "secondary",
  size = "md",
  className = "",
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: "sm" | "md";
}) {
  return (
    <button
      className={`pressable inline-flex items-center justify-center gap-1.5 rounded-ctl font-[550] transition-colors duration-150 ${
        size === "sm" ? "h-7 px-2.5 text-[12.5px]" : "h-8.5 px-3.5 text-[13px]"
      } ${buttonStyles[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Badge({
  tone = "neutral",
  children,
  className = "",
}: {
  tone?: "neutral" | "primary" | "accent" | "success" | "danger";
  children: ReactNode;
  className?: string;
}) {
  const tones = {
    neutral: "bg-surface-2 text-muted",
    primary: "bg-primary-soft text-primary-strong",
    accent: "bg-accent-soft text-accent-deep",
    success: "bg-success-soft text-success",
    danger: "bg-danger-soft text-danger",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-[550] ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function Field({
  label,
  htmlFor,
  help,
  children,
  className = "",
}: {
  label: string;
  htmlFor?: string;
  help?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={htmlFor} className="text-[12.5px] font-[550] text-ink">
        {label}
      </label>
      {children}
      {help ? <p className="text-[12px] text-muted">{help}</p> : null}
    </div>
  );
}

export const inputClass =
  "h-8.5 w-full rounded-ctl border border-line bg-bg px-2.5 text-[13px] text-ink placeholder:text-faint hover:border-line-strong focus:border-primary transition-colors duration-150";

export function Select({
  className = "",
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className={`relative inline-flex ${className}`}>
      <select
        className={`${inputClass} appearance-none pr-7 cursor-pointer`}
        {...rest}
      >
        {children}
      </select>
      <CaretDown
        size={12}
        weight="bold"
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted"
      />
    </span>
  );
}

export function SectionHeading({ children }: { children: ReactNode }) {
  return <h2 className="text-[15px] font-[650] tracking-[-0.01em] text-ink">{children}</h2>;
}

/**
 * Pure-CSS tooltip (transitions.dev 17). Works on hover and on
 * keyboard focus; the trigger child gets `t-tt-trigger` + aria wiring.
 */
export function Tooltip({
  tip,
  children,
  className = "",
}: {
  tip: string;
  children: ReactElement<{ className?: string; "aria-describedby"?: string }>;
  className?: string;
}) {
  const id = useId();
  const trigger = cloneElement(children, {
    className: `${children.props.className ?? ""} t-tt-trigger`,
    "aria-describedby": id,
  });
  return (
    <span className={`t-tt-wrap ${className}`}>
      {trigger}
      <span className="t-tt" id={id} role="tooltip">
        {tip}
      </span>
    </span>
  );
}
