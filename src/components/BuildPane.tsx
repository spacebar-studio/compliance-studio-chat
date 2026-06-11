import { useEffect, useRef, useState } from "react";
import { ArrowUp, CaretDown, ClockCounterClockwise, PlusCircle } from "@phosphor-icons/react";
import { useStudio } from "../store";
import type { ChatMessage, ChatSession } from "../data/types";
import { SAMPLE_PROMPTS } from "../data/seeds";
import { timeAgo } from "../lib/time";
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

/** A collapsed past conversation; expands inline, read-only. */
function SessionCard({ session, productId }: { session: ChatSession; productId: string }) {
  const [expanded, setExpanded] = useState(false);
  const writes = session.messages.filter((m) => m.kind === "receipt").length;

  return (
    <div className="rounded-panel border border-line/80 bg-surface/40">
      <button
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left"
      >
        <ClockCounterClockwise size={13} className="shrink-0 text-faint" aria-hidden />
        <span className="min-w-0 flex-1 truncate text-[12.5px] font-[550] text-ink/85">
          {session.title || "Session"}
        </span>
        <span className="shrink-0 text-[11px] text-faint">
          {timeAgo(session.startedAt)}
          {writes > 0 ? ` · ${writes} write${writes === 1 ? "" : "s"}` : ""}
        </span>
        <CaretDown
          size={11}
          weight="bold"
          className={`shrink-0 text-faint transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
        />
      </button>
      <div
        className="grid transition-[grid-template-rows] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
        style={{ gridTemplateRows: expanded ? "1fr" : "0fr" }}
      >
        <div className="overflow-hidden">
          <div className="flex flex-col gap-4 border-t border-line/60 px-3.5 pb-4 pt-4">
            {session.messages.map((m) => (
              <Message key={m.id} msg={m} productId={productId} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function BuildPane() {
  const productId = useStudio((s) => s.selectedId);
  const sessions = useStudio((s) => s.products[s.selectedId].sessions);
  const configured = useStudio((s) => s.products[s.selectedId].configured);
  const busy = useStudio((s) => !!s.assistantBusy[s.selectedId]);
  const startNewSession = useStudio((s) => s.startNewSession);
  const scrollRef = useRef<HTMLDivElement>(null);

  const current = sessions.length > 0 ? sessions[sessions.length - 1] : undefined;
  const previous = sessions.slice(0, -1);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [current?.messages.length, productId]);

  if (!configured && sessions.length === 0) {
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
          {previous.length > 0 ? (
            <div className="flex flex-col gap-2">
              <p className="px-0.5 text-[11px] font-[550] text-faint">
                Earlier sessions · {previous.length}
              </p>
              {previous.map((s) => (
                <SessionCard key={s.id} session={s} productId={productId} />
              ))}
            </div>
          ) : null}

          {previous.length > 0 ? (
            <div className="flex items-center gap-3 py-1">
              <span aria-hidden className="h-px flex-1 bg-line/70" />
              <span className="text-[11px] text-faint">
                Current session
                {current && current.messages.length > 0
                  ? ` · started ${timeAgo(current.startedAt)}`
                  : ""}
              </span>
              <span aria-hidden className="h-px flex-1 bg-line/70" />
            </div>
          ) : null}

          {current && current.messages.length > 0 ? (
            <>
              <div className="-mt-1 flex justify-end">
                <button
                  onClick={() => startNewSession(productId)}
                  disabled={busy}
                  className="pressable flex items-center gap-1.5 rounded-[6px] px-2 py-1 text-[11.5px] font-[550] text-muted transition-colors duration-150 hover:bg-surface hover:text-ink disabled:text-faint"
                >
                  <PlusCircle size={13} weight="bold" />
                  New session
                </button>
              </div>
              {current.messages.map((m) => (
                <Message key={m.id} msg={m} productId={productId} />
              ))}
            </>
          ) : (
            <div className="rounded-panel border border-line bg-surface/60 px-4 py-3.5 text-[13px] leading-relaxed text-muted">
              {previous.length > 0
                ? `A fresh thread. Ask for a change ("add Japan", "raise the chat age to 16") and every write lands here as a receipt — earlier sessions stay above.`
                : `Ask for a change ("add Germany", "raise the chat age to 16") and every resulting write will appear here as a receipt.`}
            </div>
          )}
        </div>
      </div>
      <Composer productId={productId} />
    </div>
  );
}
