import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  CaretDown,
  Circuitry,
  FileText,
  Plugs,
  ShieldCheck,
  Sparkle,
} from "@phosphor-icons/react";
import { useStudio, usePreviewParams } from "../store";
import type { ChatMessage } from "../data/types";
import { DATA_ELEMENTS, JURISDICTIONS } from "../data/jurisdictions";
import { stageLabel } from "./Sidebar";
import { AgeGateWidget } from "./PreviewPane";
import { Shimmer, SuccessCheck } from "../lib/transitions";
import { SessionHistory } from "./SessionHistory";
import { timeAgo } from "../lib/time";

/**
 * Exploration v3 — "Agent". The pattern inverted: instead of an app with
 * an assistant inside it, this is YOUR agent with Compliance Studio
 * running inside it. The agent holds your broader context (workspace
 * files, connected tools) and operates the app through MCP while you
 * watch it work in the embedded window.
 */

const WORKSPACE_FILES = [
  {
    name: "product-brief.md",
    body: `# Product brief\n\nWorking titles and audience notes for the current slate. Starhaven targets teens (13-17) with voice chat, trading, and seasonal loot. Doodlebug is under-13 with moderated sharing. Launch order: UK, Brazil, then US/Canada.`,
  },
  {
    name: "brand-guidelines.md",
    body: `# Brand\n\nVoice: precise, calm, honest. Primary #7C5CFC on near-black. Consent surfaces must never overstate what we know about a player.`,
  },
  {
    name: "markets.csv",
    body: `market,priority,note\nGB,1,"OSA/AADC — high-privacy defaults"\nBR,1,"ECA Digital — verifiable consent"\nUS,2,"COPPA + state teen laws"\nJP,3,"APPI guidance"`,
  },
];

const CONNECTIONS = [
  { name: "Compliance Studio", detail: "MCP · 6 tools", live: true },
  { name: "Notion", detail: "MCP · workspace", live: true },
  { name: "Google Drive", detail: "connector", live: false },
];

/* ---------------------------------------------------------------- */
/* Context rail                                                      */
/* ---------------------------------------------------------------- */

function ContextRail() {
  const [openFile, setOpenFile] = useState<string | null>(null);
  return (
    <aside className="hidden w-[250px] shrink-0 flex-col border-r border-line bg-surface/40 lg:flex" aria-label="Agent context">
      <div className="px-4 pb-2 pt-4">
        <p className="text-[11px] font-[600] text-faint">Workspace context</p>
      </div>
      <div className="flex flex-col gap-1 px-2">
        {WORKSPACE_FILES.map((f) => {
          const open = openFile === f.name;
          return (
            <div key={f.name} className="rounded-[8px]">
              <button
                onClick={() => setOpenFile(open ? null : f.name)}
                aria-expanded={open}
                className={`pressable flex w-full items-center gap-2 rounded-[8px] px-2 py-1.5 text-left transition-colors duration-150 ${
                  open ? "bg-surface-2/70 text-ink" : "text-muted hover:bg-surface-2/50 hover:text-ink"
                }`}
              >
                <FileText size={13} className="shrink-0 text-faint" />
                <span className="min-w-0 flex-1 truncate font-mono text-[11.5px]">{f.name}</span>
                <CaretDown
                  size={10}
                  weight="bold"
                  className={`shrink-0 text-faint transition-transform duration-200 ${open ? "rotate-180" : ""}`}
                />
              </button>
              <div
                className="grid transition-[grid-template-rows] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
                style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
              >
                <div className="overflow-hidden">
                  <pre className="mx-2 mb-2 overflow-x-auto whitespace-pre-wrap rounded-[8px] bg-bg/80 p-2.5 font-mono text-[10px] leading-relaxed text-muted">
                    {f.body}
                  </pre>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="px-4 pb-2 pt-5">
        <p className="text-[11px] font-[600] text-faint">Connections</p>
      </div>
      <div className="flex flex-col gap-0.5 px-2">
        {CONNECTIONS.map((c) => (
          <div key={c.name} className="flex items-center gap-2 rounded-[8px] px-2 py-1.5">
            <Plugs size={13} className="shrink-0 text-faint" />
            <span className="min-w-0 flex-1 truncate text-[12px] text-ink/85">{c.name}</span>
            <span className={`text-[10px] ${c.live ? "text-success" : "text-faint"}`}>
              {c.live ? "● " : "○ "}
              {c.detail}
            </span>
          </div>
        ))}
      </div>

      <p className="mt-auto px-4 pb-4 text-[10.5px] leading-relaxed text-faint">
        Your agent reads this context and operates Compliance Studio through its MCP tools — the
        app never sees more than the writes.
      </p>
    </aside>
  );
}

/* ---------------------------------------------------------------- */
/* Agent thread                                                      */
/* ---------------------------------------------------------------- */

function ToolCall({ msg, productId }: { msg: ChatMessage; productId: string }) {
  const receipt = useStudio((s) =>
    msg.receiptId ? s.products[productId].receipts.find((r) => r.id === msg.receiptId) : undefined
  );
  const [expanded, setExpanded] = useState(false);
  if (!receipt) return null;
  return (
    <div className="rise-in w-full max-w-[480px] overflow-hidden rounded-panel border border-line bg-bg/70">
      <button
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="flex w-full items-center gap-2 px-3 py-2 text-left"
      >
        <Circuitry size={13} className={`shrink-0 ${receipt.status === "error" ? "text-danger" : "text-primary-strong"}`} />
        <code className="min-w-0 flex-1 truncate font-mono text-[11.5px] text-ink/90">
          compliance-studio.<span className="font-[650]">{receipt.tool}</span>
        </code>
        {receipt.status === "confirmed" ? (
          <SuccessCheck show size={12} className="shrink-0 text-success" />
        ) : receipt.status === "error" ? (
          <span className="shrink-0 text-[10.5px] font-[600] text-danger">rejected</span>
        ) : (
          <Shimmer text="running" className="shrink-0 text-[10.5px]" />
        )}
        <CaretDown
          size={10}
          weight="bold"
          className={`shrink-0 text-faint transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
        />
      </button>
      <p className="px-3 pb-2 text-[11.5px] text-muted">{receipt.summary}</p>
      <div
        className="grid transition-[grid-template-rows] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
        style={{ gridTemplateRows: expanded ? "1fr" : "0fr" }}
      >
        <div className="overflow-hidden">
          <pre className="mx-3 mb-3 overflow-x-auto rounded-[8px] bg-surface-2 p-2.5 font-mono text-[10.5px] leading-relaxed text-ink/80">
            {JSON.stringify(receipt.payload, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
}

function AgentMessage({ msg, productId }: { msg: ChatMessage; productId: string }) {
  if (msg.role === "user") {
    return (
      <div className="rise-in flex justify-end">
        <p className="max-w-[80%] rounded-panel rounded-br-[4px] bg-surface-2/70 px-3.5 py-2.5 text-[13px] leading-relaxed">
          {msg.text}
        </p>
      </div>
    );
  }
  if (msg.kind === "thinking") {
    return (
      <div className="rise-in flex items-start gap-2.5">
        <AgentAvatar />
        <Shimmer text={`${msg.text}…`} className="mt-1 text-[12.5px]" />
      </div>
    );
  }
  if (msg.kind === "receipt") {
    return (
      <div className="flex items-start gap-2.5">
        <span className="w-6 shrink-0" aria-hidden />
        <ToolCall msg={msg} productId={productId} />
      </div>
    );
  }
  return (
    <div className="rise-in flex items-start gap-2.5">
      <AgentAvatar />
      <p className="mt-0.5 max-w-[85%] text-[13px] leading-relaxed text-ink/90">{msg.text}</p>
    </div>
  );
}

function AgentAvatar() {
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[8px] bg-gradient-to-br from-primary to-accent/70 text-white">
      <Sparkle size={13} weight="fill" />
    </span>
  );
}

/* ---------------------------------------------------------------- */
/* The embedded app window                                           */
/* ---------------------------------------------------------------- */

function AppWindow({ productId }: { productId: string }) {
  const p = useStudio((s) => s.products[productId]);
  const busy = useStudio((s) => !!s.assistantBusy[productId]);
  const run = useStudio((s) => s.lifecycle[productId]);
  const params = usePreviewParams(productId);
  const cfg = p.environments.test.snapshot ?? p.config;
  const stage = stageLabel(p);

  // Pulse the window when a write confirms, so you can see the agent work.
  const [pulse, setPulse] = useState(0);
  const lastRev = useRef(p.serverRevision);
  useEffect(() => {
    if (p.serverRevision !== lastRev.current) {
      lastRev.current = p.serverRevision;
      setPulse((n) => n + 1);
    }
  }, [p.serverRevision]);

  const marketCodes = cfg.jurisdictions.map((j) => j.code);
  const jur = marketCodes.includes(params.jurisdiction) ? params.jurisdiction : (marketCodes[0] ?? "GB");

  return (
    <aside className="hidden w-[420px] shrink-0 flex-col p-4 pl-0 xl:flex" aria-label="Compliance Studio window">
      <div
        key={pulse}
        className={`flex min-h-0 flex-1 flex-col overflow-hidden rounded-[12px] border border-line bg-surface shadow-[0_24px_64px_-24px_rgb(0_0_0_/_0.8)] ${
          pulse > 0 ? "agent-pulse" : ""
        }`}
      >
        {/* Browser chrome */}
        <div className="flex h-9 shrink-0 items-center gap-2 border-b border-line bg-surface-2/50 px-3">
          <span className="flex gap-1.5" aria-hidden>
            {[0, 1, 2].map((i) => (
              <span key={i} className="h-2.5 w-2.5 rounded-full bg-line-strong" />
            ))}
          </span>
          <span className="mx-auto flex min-w-0 flex-1 items-center justify-center gap-1.5 truncate rounded-[6px] bg-bg/70 px-3 py-1 text-center font-mono text-[10px] text-muted">
            <ShieldCheck size={11} className="shrink-0 text-primary-strong" />
            compliance.k-id.com/studio
          </span>
          {(busy || run) && (
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-[9.5px] font-[600] text-primary-strong">
              <Sparkle size={9} weight="fill" />
              agent
            </span>
          )}
        </div>

        {/* The app inside */}
        <div className="pane-scroll flex-1 overflow-y-auto">
          <div className="border-b border-line px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-[13.5px] font-[650]">{p.config.name}</p>
              <span className={`flex shrink-0 items-center gap-1.5 text-[11px] font-[550] ${stage.className}`}>
                <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${stage.dot}`} />
                {stage.text}
              </span>
            </div>
            <p className="mt-0.5 font-mono text-[10.5px] text-faint">
              draft v{p.draftVersion} · r{p.serverRevision}
              {p.environments.test.version !== null ? ` · test v${p.environments.test.version}` : ""}
            </p>
          </div>

          {p.configured ? (
            <>
              <div className="border-b border-line px-4 py-3">
                <p className="text-[10.5px] font-[600] text-faint">CONFIGURATION</p>
                <div className="mt-2 flex flex-col gap-1.5 text-[11.5px]">
                  <p className="flex justify-between gap-3">
                    <span className="text-muted">Markets</span>
                    <span className="text-right">
                      {cfg.jurisdictions.map((j) => JURISDICTIONS[j.code].flag).join(" ")}{" "}
                      <span className="text-faint">{cfg.jurisdictions.length}</span>
                    </span>
                  </p>
                  <p className="flex justify-between gap-3">
                    <span className="text-muted">Permissions</span>
                    <span>{cfg.permissions.length} registered</span>
                  </p>
                  <p className="flex justify-between gap-3">
                    <span className="text-muted">Assurance</span>
                    <span>
                      {cfg.baseline.ageAssurance === "verified"
                        ? cfg.baseline.assuranceMethod === "facial-estimation"
                          ? `face scan ${cfg.baseline.assuranceConfidence}%`
                          : "ID scan"
                        : "declared"}
                    </span>
                  </p>
                  <p className="flex justify-between gap-3">
                    <span className="text-muted">Data notices</span>
                    <span className="truncate text-right">
                      {cfg.dataNotices.slice(0, 3).map((d) => DATA_ELEMENTS[d] ?? d).join(", ")}
                      {cfg.dataNotices.length > 3 ? ` +${cfg.dataNotices.length - 3}` : ""}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-center px-4 py-4">
                <p className="mb-3 self-start text-[10.5px] font-[600] text-faint">
                  LIVE PREVIEW · {JURISDICTIONS[jur]?.name ?? jur} · age {params.testAge}
                </p>
                <div className="w-[250px] overflow-hidden rounded-[22px] border border-line-strong bg-surface shadow-[0_16px_40px_-16px_rgb(0_0_0_/_0.7)]">
                  <div className="h-[440px]">
                    <AgeGateWidget config={cfg} jurisdictionCode={jur} testAge={params.testAge} />
                  </div>
                </div>
                <p className="mt-3 text-center text-[10px] text-faint">
                  {p.environments.test.snapshot
                    ? `Reflects Test v${p.environments.test.version} · pushed ${timeAgo(p.environments.test.pushedAt)}`
                    : "Rendering the draft — not in Test yet"}
                </p>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center px-6 py-16 text-center">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-2 text-muted">
                <ShieldCheck size={18} />
              </span>
              <p className="mt-3 text-[12.5px] font-[600]">Nothing configured yet</p>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
                Ask your agent to set this product up — you'll watch the writes land here.
              </p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

/* ---------------------------------------------------------------- */
/* The agent shell                                                   */
/* ---------------------------------------------------------------- */

export function AgentExperience() {
  const productId = useStudio((s) => s.selectedId);
  const p = useStudio((s) => s.products[s.selectedId]);
  const order = useStudio((s) => s.order);
  const products = useStudio((s) => s.products);
  const select = useStudio((s) => s.select);
  const newProduct = useStudio((s) => s.newProduct);
  const busy = useStudio((s) => !!s.assistantBusy[s.selectedId]);
  const run = useStudio((s) => s.lifecycle[s.selectedId]);
  const sendBrief = useStudio((s) => s.sendBrief);
  const pushToTest = useStudio((s) => s.pushToTest);
  const [text, setText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const sessions = p.sessions;
  const current = sessions[sessions.length - 1];
  const messages = current?.messages ?? [];

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, productId, run]);

  const send = (t: string) => {
    const trimmed = t.trim();
    if (!trimmed || busy) return;
    setText("");
    // Lifecycle verbs the agent handles itself via MCP.
    if (/\b(push|promote)\b.*\btest\b/i.test(trimmed) || /^push$/i.test(trimmed)) {
      pushToTest(productId);
      return;
    }
    sendBrief(productId, trimmed);
  };

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col">
      {/* Agent chrome */}
      <header className="flex h-12 shrink-0 items-center gap-3 border-b border-line px-4">
        <AgentAvatar />
        <div className="leading-tight">
          <p className="text-[13px] font-[650] tracking-[-0.01em]">Your agent</p>
          <p className="text-[10.5px] text-faint">
            personal context · operating Compliance Studio via MCP
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <label htmlFor="agent-product" className="text-[11px] text-faint">
            Working on
          </label>
          <select
            id="agent-product"
            value={productId}
            onChange={(e) => (e.target.value === "__new" ? newProduct() : select(e.target.value))}
            className="h-8 cursor-pointer rounded-ctl border border-line bg-bg px-2.5 text-[12.5px] outline-none hover:border-line-strong focus:border-primary"
          >
            {order.map((id) => (
              <option key={id} value={id}>
                {products[id].config.name}
              </option>
            ))}
            <option value="__new">+ New product</option>
          </select>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <ContextRail />

        {/* Thread */}
        <main className="flex min-w-0 flex-1 flex-col">
          <div ref={scrollRef} className="pane-scroll flex-1 overflow-y-auto px-6 py-6">
            <div className="mx-auto flex max-w-[620px] flex-col gap-4">
              <div className="rounded-panel border border-line bg-surface/40 px-4 py-3.5">
                <p className="flex items-center gap-2 text-[11.5px] font-[600] text-muted">
                  <Sparkle size={12} weight="fill" className="text-primary-strong" />
                  Agent session
                </p>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
                  I've read{" "}
                  {WORKSPACE_FILES.map((f, i) => (
                    <span key={f.name}>
                      <code className="rounded bg-surface-2 px-1 py-0.5 font-mono text-[10.5px] text-ink/85">
                        {f.name}
                      </code>
                      {i < WORKSPACE_FILES.length - 1 ? " " : ""}
                    </span>
                  ))}{" "}
                  and connected to Compliance Studio. Describe a product (or ask for changes) and
                  I'll configure it in the app on the right — every MCP write shows here first.
                </p>
              </div>

              <SessionHistory
                productId={productId}
                renderMessage={(m) => <AgentMessage msg={m} productId={productId} />}
              />

              {messages.map((m) => (
                <AgentMessage key={m.id} msg={m} productId={productId} />
              ))}

              {run ? (
                <div className="flex items-start gap-2.5">
                  <AgentAvatar />
                  <Shimmer
                    text={
                      run.phase === "done"
                        ? "Confirmed by Compliance Studio"
                        : `Operating the app: ${run.phase} (${run.target})…`
                    }
                    className="mt-1 text-[12.5px]"
                  />
                </div>
              ) : null}
            </div>
          </div>

          <div className="shrink-0 border-t border-line px-6 py-4">
            <div className="mx-auto max-w-[620px]">
              <div className="flex items-end gap-2 rounded-panel border border-line bg-bg p-2 transition-[border-color,box-shadow] duration-150 focus-within:border-primary focus-within:shadow-[0_0_0_1px_rgb(124_92_252_/_0.35),0_8px_40px_-12px_rgb(124_92_252_/_0.25)]">
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      send(text);
                    }
                  }}
                  rows={1}
                  disabled={busy}
                  aria-label="Ask your agent"
                  placeholder={
                    busy
                      ? "The agent is operating Compliance Studio…"
                      : p.configured
                        ? `Ask your agent — "add Japan", "push to test", "raise chat to 16"`
                        : "Describe the product and your agent sets it up"
                  }
                  className="max-h-32 flex-1 resize-none bg-transparent px-1.5 py-1 text-[13px] leading-relaxed outline-none placeholder:text-faint disabled:text-faint"
                />
                <button
                  onClick={() => send(text)}
                  disabled={!text.trim() || busy}
                  aria-label="Send to agent"
                  className="pressable flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-[8px] bg-primary text-primary-ink transition-colors duration-150 hover:bg-primary-strong disabled:bg-surface-2 disabled:text-faint"
                >
                  <ArrowUp size={14} weight="bold" />
                </button>
              </div>
              <p className="mt-2 text-center text-[10.5px] text-faint">
                Your agent, your context — Compliance Studio only receives the MCP writes. Not
                legal advice.
              </p>
            </div>
          </div>
        </main>

        <AppWindow productId={productId} />
      </div>
    </div>
  );
}
