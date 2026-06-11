import { useEffect, useRef, useState } from "react";
import { ArrowUp } from "@phosphor-icons/react";
import { useStudio } from "../store";
import type { ChatMessage } from "../data/types";
import { SAMPLE_PROMPTS } from "../data/seeds";
import { ReceiptCard } from "./ReceiptCard";
import { Shimmer } from "../lib/transitions";

function Message({ msg, productId }: { msg: ChatMessage; productId: string }) {
  const receipt = useStudio((s) =>
    msg.receiptId ? s.products[productId].receipts.find((r) => r.id === msg.receiptId) : undefined
  );
  const setView = useStudio((s) => s.setView);
  const pushToTest = useStudio((s) => s.pushToTest);
  const setPreviewOpen = useStudio((s) => s.setPreviewOpen);

  if (msg.role === "user") {
    return (
      <div className="rise-in flex justify-end">
        <p className="max-w-[78%] rounded-panel rounded-br-[4px] bg-surface px-3.5 py-2.5 text-[13.5px] leading-relaxed">
          {msg.text}
        </p>
      </div>
    );
  }

  if (msg.kind === "thinking") {
    return (
      <div className="rise-in py-0.5">
        <Shimmer text={`${msg.text}…`} className="text-[13px]" />
      </div>
    );
  }

  if (msg.kind === "receipt" && receipt) {
    return <ReceiptCard receipt={receipt} />;
  }

  return (
    <div className="rise-in max-w-[92%]">
      <p className="text-[13.5px] leading-relaxed text-ink">{msg.text}</p>
      {msg.suggestions ? (
        <div className="stagger-children mt-3 flex flex-wrap gap-2">
          {msg.suggestions.map((s) => (
            <button
              key={s.action}
              onClick={() => {
                if (s.action === "configure") setView("configure");
                if (s.action === "push-test") pushToTest(productId);
                if (s.action === "preview") setPreviewOpen(true);
              }}
              className="rise-in pressable rounded-full border border-line bg-bg px-3.5 py-1.5 text-[12.5px] font-[550] text-ink transition-colors duration-150 hover:border-primary/50 hover:bg-primary-soft"
            >
              {s.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function Composer({ productId, autoFocus }: { productId: string; autoFocus?: boolean }) {
  const [text, setText] = useState("");
  const busy = useStudio((s) => !!s.assistantBusy[productId]);
  const sendBrief = useStudio((s) => s.sendBrief);
  const ref = useRef<HTMLTextAreaElement>(null);

  const send = () => {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    setText("");
    sendBrief(productId, trimmed);
  };

  return (
    <div className="border-t border-line bg-bg px-5 py-4">
      <div className="mx-auto max-w-[640px]">
        <div className="flex items-end gap-2 rounded-panel border border-line bg-bg p-2 transition-[border-color,box-shadow] duration-150 focus-within:border-primary focus-within:shadow-[0_0_0_1px_rgb(124_92_252_/_0.35),0_8px_40px_-12px_rgb(124_92_252_/_0.25)]">
          <textarea
            ref={ref}
            autoFocus={autoFocus}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            rows={text.includes("\n") ? 3 : 1}
            placeholder={busy ? "The assistant is writing to Compliance Studio…" : "Describe a change, a new market, or a question"}
            disabled={busy}
            aria-label="Message the Studio Assistant"
            className="max-h-32 flex-1 resize-none bg-transparent px-1.5 py-1 text-[13.5px] leading-relaxed outline-none placeholder:text-faint disabled:text-faint"
          />
          <button
            onClick={send}
            disabled={!text.trim() || busy}
            aria-label="Send message"
            className="pressable flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-[8px] bg-primary text-primary-ink transition-colors duration-150 hover:bg-primary-strong disabled:bg-surface-2 disabled:text-faint"
          >
            <ArrowUp size={14} weight="bold" />
          </button>
        </div>
        <p className="mt-2 text-center text-[11px] text-faint">
          The Studio Assistant proposes reviewed drafts grounded in neimo. Not legal advice.
        </p>
      </div>
    </div>
  );
}

function Onboarding({ productId }: { productId: string }) {
  const sendBrief = useStudio((s) => s.sendBrief);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className="flex flex-1 items-center justify-center px-6">
      <div className={`t-stagger w-full max-w-[560px] text-center ${shown ? "is-shown" : ""}`}>
        <h2 className="t-stagger-line t-stagger-line--1 text-[22px] font-[650] tracking-[-0.02em]">
          Describe your product.
        </h2>
        <p className="t-stagger-line t-stagger-line--2 mx-auto mt-2.5 max-w-[44ch] text-[13.5px] leading-relaxed text-muted">
          The Studio Assistant turns a plain-language description into a real compliance setup:
          baseline, permissions, and per-market overrides, written to Compliance Studio as
          auditable receipts.
        </p>
        <div className="t-stagger-line t-stagger-line--3 mt-7 flex flex-col gap-2">
          {SAMPLE_PROMPTS.map((s) => (
            <button
              key={s}
              onClick={() => sendBrief(productId, s)}
              className="pressable rounded-panel border border-line bg-bg px-4 py-3 text-left text-[13px] leading-relaxed text-ink/85 transition-colors duration-150 hover:border-primary/40 hover:bg-surface focus-visible:border-primary/40"
            >
              {s}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function BuildPane() {
  const productId = useStudio((s) => s.selectedId);
  const chat = useStudio((s) => s.products[s.selectedId].chat);
  const configured = useStudio((s) => s.products[s.selectedId].configured);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chat.length, productId]);

  if (!configured && chat.length === 0) {
    return (
      <div className="flex h-full flex-col">
        <Onboarding productId={productId} />
        <Composer productId={productId} autoFocus />
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div ref={scrollRef} className="pane-scroll flex-1 overflow-y-auto px-5 py-5">
        <div className="mx-auto flex max-w-[640px] flex-col gap-4">
          {chat.length === 0 ? (
            <div className="rounded-panel border border-line bg-surface/60 px-4 py-3.5 text-[13px] leading-relaxed text-muted">
              {`This product was configured before the assistant kept history. Ask for a change ("add Germany", "raise the chat age to 16") and every resulting write will appear here as a receipt.`}
            </div>
          ) : (
            chat.map((m) => <Message key={m.id} msg={m} productId={productId} />)
          )}
        </div>
      </div>
      <Composer productId={productId} />
    </div>
  );
}
