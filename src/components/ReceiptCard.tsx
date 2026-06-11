import { useState } from "react";
import { CaretDown, CircleNotch, WarningCircle } from "@phosphor-icons/react";
import type { Receipt } from "../data/types";
import { SuccessCheck } from "../lib/transitions";

export function ReceiptCard({ receipt }: { receipt: Receipt }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      className={`rise-in w-full max-w-[440px] rounded-panel border bg-bg transition-colors duration-300 ${
        receipt.status === "error" ? "border-danger/40" : "border-line"
      }`}
    >
      <button
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="flex w-full items-center gap-2 px-3 py-2 text-left"
      >
        <span className="flex h-4 w-4 shrink-0 items-center justify-center">
          {receipt.status === "pending" ? (
            <CircleNotch size={13} className="animate-spin text-muted motion-reduce:animate-none" aria-label="Writing" />
          ) : receipt.status === "error" ? (
            <WarningCircle size={14} weight="bold" className="text-danger" aria-label="Rejected" />
          ) : (
            <SuccessCheck show size={14} className="text-success" />
          )}
        </span>
        <code className="font-mono text-[12px] font-[550] text-ink">{receipt.tool}</code>
        <span className="ml-auto flex items-center gap-2">
          {receipt.status === "confirmed" ? (
            <code className="font-mono text-[11px] text-faint">r{receipt.revision}</code>
          ) : null}
          <CaretDown
            size={11}
            weight="bold"
            className={`text-faint transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
          />
        </span>
      </button>
      <p className={`px-3 pb-2 text-[12.5px] ${receipt.status === "error" ? "text-danger" : "text-muted"}`}>
        {receipt.summary}
      </p>
      <div
        className="grid transition-[grid-template-rows] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
        style={{ gridTemplateRows: expanded ? "1fr" : "0fr" }}
      >
        <div className="overflow-hidden">
          <pre className="mx-3 mb-3 overflow-x-auto rounded-[8px] bg-surface-2 p-2.5 font-mono text-[11px] leading-relaxed text-ink/80">
            {JSON.stringify(receipt.payload, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
}
