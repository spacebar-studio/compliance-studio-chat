# Promote Lifecycle (Draft → Test → Review → Live) — Product Spec

| | |
|---|---|
| **Status** | Draft |
| **Canonical** | GitHub: `specs/promote-lifecycle.md` |
| **Execution** | Linear: [project / issue](#) — not yet created |
| **Design** | Working prototype: `~/3.0` lifecycle bar + `promote` MCP path |
| **Metrics** | `[NEEDS CLARIFICATION: no instrumentation exists yet]` |
| **Companion docs** | `specs/promote-lifecycle.review.md` |

> **Right-size before writing.** Standard Product Spec. The weight here is correctness and the Live boundary, not novelty.

---

## 0 · TL;DR

For a developer managing a configured k-ID product, this is the safe path from a working draft to a live, jurisdiction-aware configuration: **Draft → Test → Review → Live**, where each promotion re-snapshots the current config into that environment and only advances the local state when Compliance Studio confirms it. The one reason it should exist: **compliance config is exactly the kind of change you must be able to stage, preview, and reverse before it touches real children — shipping it like a code deploy (with a test environment and a human gate before Live) is the difference between a toy and infrastructure.** The smallest shaped change: a one-click "push to Test" that reliably re-snapshots the draft into the test environment (so the preview reflects it), plus an honest Live step that hands off to the dashboard rather than pretending the portal can publish.

## 1 · Why

Configuration that governs children's experiences cannot be edited live in place. Developers need to change something, see it in Test, get it reviewed, and only then go Live — with confidence that "push to Test" actually moved their latest work, and that nothing claims to be Live when it isn't.

| Question | Answer |
|---|---|
| **Customer / user** | Developers/PMs operating a live or near-live k-ID product; LPR/admin for the review gate. |
| **Moment of pain** | They change config and either can't tell if it took effect, or fear an edit will hit production immediately. They need staging + a reversible, auditable path. |
| **Current workaround** | Edit directly in the Compliance Studio dashboard and hope; or ask k-ID to stage changes. |
| **Evidence** | Repo/build evidence: the MCP `promote` tool exposes `target: test | review` only — "pushing to live is only available through the dashboard UI." A real correctness bug surfaced in this build: a lifecycle "push to Test" re-snapshotted a **stale** draft (the chat path worked because it saves before promoting), so the preview looked unchanged and the button felt fake. `> [assumption — confirm the fix holds in a token'd session]` |
| **Why now** | The conversational builder makes config changes frequent and fast; without a trustworthy staging path, fast editing is dangerous, not useful. |
| **Commercial unlock** | **Risk/compliance-debt reduction** (staged, reversible, audited changes) and **satisfaction** (developers trust the system). Enables the "edit confidently" loop the rest of the product depends on. |
| **Prioritization signal** | Risk/compliance-debt + satisfaction. Foundational enabler, not a growth feature on its own. |
| **Who is excluded** | Customers who only ever change config through the dashboard and don't use the portal's promote path. |

## 2 · What — in and explicitly out

The shape is a lifecycle control with four environments. Promotion to Test/Review goes through the MCP `promote` tool and is **confirmed-only** — local state and the stamped version advance only after Compliance Studio returns success. Live is explicitly **not** a portal action.

| In | What it means | Explicitly out |
|---|---|---|
| Push to Test (re-snapshot draft → test) | Flushes the current draft (saves first) then promotes, so Test always reflects the latest config | Portal publishing to **Live** (dashboard-only, by platform constraint) |
| Submit for Review | `promote target: review`; blocks Live until approved | Auto-approval of review |
| Confirmed-only advancement + per-stage version | Local lifecycle advances only on MCP confirm; each stage shows the version it holds | Optimistic UI that claims promotion before the server confirms |
| Honest Live handoff | Live step points the user to the Compliance Studio dashboard; never fakes a "Live — confirmed" | Pretending the portal completed a Live publish |

**Smallest useful v1:** A "push to Test" that (a) writes the current draft to Compliance Studio, (b) promotes to Test, (c) advances state only on confirm, and (d) reliably updates the live preview — plus a Live step that is honest about being dashboard-only. Review submission can follow.

**Dependencies / constraints that matter:** Platform constraint — `promote` supports `test`/`review` only; Live is dashboard-only and must stay a human gate. Test-env propagation latency means "did it work" needs a re-fetch/poll window. Promotion re-snapshots the **draft**, so unsaved portal edits must be flushed *before* promoting (the root cause of the stale-push bug).

## 3 · Hypothesis + metrics

**Hypothesis:** Default belief is that promotion is plumbing nobody notices. It's proven *necessary* if, without it, developers distrust edits (bypass to the dashboard, or stop editing); proven *working* if push-to-Test reliably reflects changes and promotions advance state without false positives.

| Test | Metric | What working means |
|---|---|---|
| Push-to-Test is trustworthy | % of push-to-Test actions where the preview reflects the change within the propagation window | Below threshold → the button is "fake" again; fix |
| Guardrail: no false Live | Count of any UI state claiming Live without a dashboard publish | Must be zero; any occurrence is a P1 trust break |
| Confirmed-only integrity | Mismatch rate between local lifecycle state and Compliance Studio truth | Any drift → confirmed-only logic is broken |

**Instrumentation:** promote attempts/results, preview-reflected-after-promote signal, lifecycle-vs-server reconciliation check. `[NEEDS INSTRUMENTATION]`

## 4 · Author's hard questions

| Question | Current answer |
|---|---|
| What kills the logic? | Silent incorrectness — a promote that "succeeds" but stages the wrong/stale config. Mitigation already identified: save the draft before promoting (mirror the chat path), confirmed-only state, and re-fetch the preview over a window. Trade-off: a promote is now save+promote, slightly slower, but correct. |
| How is this different from a generic deploy pipeline? | It's a *compliance* pipeline: the artifact is a jurisdiction-aware config governing minors, Review is an LPR/admin gate, and Live is deliberately withheld from automation. We refuse to let the portal publish to Live. |
| Biggest trust/feasibility risk? | Test-env propagation latency making correct promotes look broken (observed). Mitigation: poll/re-fetch until the preview reflects the change rather than firing once. |

**Blocked decisions:** None blocking; the Live boundary is a fixed platform constraint, not an open decision.

---

## Ship readout *(filled after launch)*
- **Shipped date:** TBD
- **Spec deltas:** TBD
- **Outcome readout:** TBD
- **Decision:** Keep · Iterate · Roll back · Kill
- **Learning:** TBD

---

Readiness: sharpen — shape and constraints are clear; correctness (save-before-promote + poll-until-reflected) needs verification in a live token'd session, and the trust metrics need instrumenting.
