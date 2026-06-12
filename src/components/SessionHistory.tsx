import { useState } from "react";
import { CaretDown, ClockCounterClockwise, PlusCircle } from "@phosphor-icons/react";
import { useStudio } from "../store";
import type { ChatMessage, ChatSession } from "../data/types";
import { timeAgo } from "../lib/time";

/**
 * Reusable conversation history: earlier sessions as collapsed, dated
 * accordions above the live thread, a "Current session" divider, and a
 * quiet New-session action. Each experience passes its own message
 * renderer so history matches its voice (dock, agent, studio).
 */
export function SessionHistory({
  productId,
  renderMessage,
  compact = false,
}: {
  productId: string;
  renderMessage: (msg: ChatMessage) => React.ReactNode;
  compact?: boolean;
}) {
  const sessions = useStudio((s) => s.products[productId].sessions);
  const busy = useStudio((s) => !!s.assistantBusy[productId]);
  const startNewSession = useStudio((s) => s.startNewSession);

  const current = sessions[sessions.length - 1];
  const previous = sessions.slice(0, -1);
  if (previous.length === 0 && (current?.messages.length ?? 0) === 0) return null;

  return (
    <div className={`flex flex-col ${compact ? "gap-2" : "gap-3"}`}>
      {previous.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <p className="px-0.5 text-[11px] font-[550] text-faint">
            Earlier sessions · {previous.length}
          </p>
          {previous.map((s) => (
            <HistoryCard key={s.id} session={s} renderMessage={renderMessage} compact={compact} />
          ))}
        </div>
      ) : null}

      {previous.length > 0 ? (
        <div className="flex items-center gap-3 py-0.5">
          <span aria-hidden className="h-px flex-1 bg-line/70" />
          <span className="text-[11px] text-faint">
            Current session
            {current && current.messages.length > 0 ? ` · ${timeAgo(current.startedAt)}` : ""}
          </span>
          <span aria-hidden className="h-px flex-1 bg-line/70" />
        </div>
      ) : null}

      {current && current.messages.length > 0 ? (
        <div className="-mt-1 flex justify-end">
          <button
            onClick={() => startNewSession(productId)}
            disabled={busy}
            className="pressable flex items-center gap-1.5 rounded-[6px] px-2 py-1 text-[11px] font-[550] text-muted transition-colors duration-150 hover:bg-surface hover:text-ink disabled:text-faint"
          >
            <PlusCircle size={12} weight="bold" />
            New session
          </button>
        </div>
      ) : null}
    </div>
  );
}

function HistoryCard({
  session,
  renderMessage,
  compact,
}: {
  session: ChatSession;
  renderMessage: (msg: ChatMessage) => React.ReactNode;
  compact: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const writes = session.messages.filter((m) => m.kind === "receipt").length;
  return (
    <div className="rounded-panel border border-line/80 bg-surface/40">
      <button
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className={`flex w-full items-center gap-2 text-left ${compact ? "px-2.5 py-2" : "px-3.5 py-2.5"}`}
      >
        <ClockCounterClockwise size={12} className="shrink-0 text-faint" aria-hidden />
        <span className="min-w-0 flex-1 truncate text-[12px] font-[550] text-ink/85">
          {session.title || "Session"}
        </span>
        <span className="shrink-0 text-[10.5px] text-faint">
          {timeAgo(session.startedAt)}
          {writes > 0 ? ` · ${writes}w` : ""}
        </span>
        <CaretDown
          size={10}
          weight="bold"
          className={`shrink-0 text-faint transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
        />
      </button>
      <div
        className="grid transition-[grid-template-rows] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
        style={{ gridTemplateRows: expanded ? "1fr" : "0fr" }}
      >
        <div className="overflow-hidden">
          <div className={`flex flex-col border-t border-line/60 ${compact ? "gap-3 px-2.5 pb-3 pt-3" : "gap-4 px-3.5 pb-4 pt-4"}`}>
            {session.messages.map((m) => (
              <div key={m.id}>{renderMessage(m)}</div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
