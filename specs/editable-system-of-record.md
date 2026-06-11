# Editable System of Record (Portal Write-Back) — Product Spec

| | |
|---|---|
| **Status** | Draft |
| **Canonical** | GitHub: `specs/editable-system-of-record.md` |
| **Execution** | Linear: [project / issue](#) — not yet created |
| **Design** | Working prototype: `~/3.0` config inspector + `/api/studio/save` write-back path |
| **Metrics** | `[NEEDS CLARIFICATION: no instrumentation exists yet]` |
| **Companion docs** | `specs/editable-system-of-record.review.md` |

> **Right-size before writing.** Standard Product Spec. The weight is the source-of-truth boundary, not UI — the config inspector already exists; the open question is whether the portal is *allowed to be* the place config is changed.

---

## 0 · TL;DR

For a developer maintaining a live or near-live k-ID product, this makes the portal's config inspector an **editable surface that writes back to Compliance Studio**, not a read-only mirror — hand-edit a permission age, a market override, or a baseline and it persists to the real system, conflict-safe and audited, in the same place you build, preview, and promote. The one reason it should exist: **the conversational builder produces real config; if that config can only be *changed* in a different surface (the dashboard) or by asking k-ID engineering, the build/edit/preview/ship loop is broken and every AI write is orphaned from every manual edit.** The smallest shaped change: a developer edits one product's baseline + permissions in the portal, Save writes to Compliance Studio with optimistic-concurrency safety, and the change is visible in the dashboard too — proving the portal is a faithful write surface, not a fork.

## 1 · Why

Configuration is not a one-time event. Post-launch, developers tune permission ages, add a market, adjust a baseline. Today that means the Compliance Studio dashboard or a support/eng request — *separate* from the portal where the product was built and is previewed. A coherent product needs one surface where building (AI), editing (human), previewing, and promoting all act on the same truth.

| Question | Answer |
|---|---|
| **Customer / user** | Developers/PMs maintaining a configured product's compliance settings over time; the Studio Assistant writing on their behalf. |
| **Moment of pain** | They need to change config after the initial build and must leave the portal to do it (dashboard) or wait on k-ID — and they can't tell if a portal edit even persisted. |
| **Current workaround** | Edit in the Compliance Studio dashboard, or file a support/eng request; round-trip to the dashboard to confirm a change took. |
| **Evidence** | Repo evidence: write-back is already wired for product, permissions, jurisdiction overrides, compliance baseline, origins, API keys, webhooks, verify flow, and branding via `/api/studio/save` (+ `saveProductToStudio`), which re-reads a **fresh revision** before each write for optimistic-concurrency safety. `[NEEDS CLARIFICATION: no evidence developers *want* to manage config in the portal rather than the dashboard.]` |
| **Why now** | Conversational setup makes config changes frequent; without a coherent editable SoR, AI writes and human edits live in two places and drift. |
| **Commercial unlock** | **Cost leverage + satisfaction** (self-serve config changes deflect support/eng touches) and **retention** (the portal becomes the daily operating surface, not a one-time setup tool). |
| **Prioritization signal** | Satisfaction + cost leverage. Foundational to the builder's coherence rather than a growth feature on its own. |
| **Who is excluded** | Customers who operate solely in the dashboard; engine-level rules not exposed as portal fields; bulk portfolio editing (per-product only in v1). |

## 2 · What — in and explicitly out

The shape is the existing config inspector, made authoritative: each section writes back through the matching MCP tool, every write re-reads a fresh revision first, conflicts surface instead of clobbering, and edits flow into the same lifecycle (dirty → Save → push to Test) as the assistant's writes.

| In | What it means | Explicitly out |
|---|---|---|
| Editable config sections → MCP write-back | `save_product`, `save_permissions`, `save_jurisdiction`, `set_compliance_baseline`, `save_origins`, etc., from the portal | The portal becoming a *second, divergent* source of truth |
| Conflict-safe writes | Fresh `get_product` revision read + `if_revision` gating before each write; surface "someone changed this, reload" | Silent last-write-wins over a dashboard edit |
| Audited, co-located edits | Every manual edit is a receipt, in the same place as build + preview + promote | Editing fields the platform can't actually enforce |
| Exact-mirror of Compliance Studio hierarchy | Portal fields map 1:1 to the real contract (Global/Local baseline, permissions, overrides) | Bulk / multi-product editing in v1 |

**Smallest useful v1:** A developer edits one product's compliance baseline and permissions in the portal; Save writes to Compliance Studio with `if_revision` safety; the change is independently visible in the dashboard. This proves the portal is a faithful, conflict-safe write surface — the precondition for trusting it as the operating surface.

**Dependencies / constraints that matter:** MCP write contracts must cover every editable field (gaps = fields that look editable but can't persist — a trust trap); optimistic concurrency is mandatory because the dashboard can edit the same product; **the source-of-truth conflict policy is an open decision** (below).

## 3 · Hypothesis + metrics

**Hypothesis:** Default belief is that developers won't trust the portal to change their *real* compliance config — they'll keep verifying in the dashboard, or keep asking k-ID. Proven wrong if portal edits persist correctly, conflicts are rare and cleanly handled, and developers stop round-tripping to the dashboard to confirm.

| Test | Metric | What working means |
|---|---|---|
| Portal is trusted to write | % of config changes originating in the portal that are not re-verified in the dashboard | High → portal is trusted as SoR; low → it's still a viewer |
| Guardrail: no lost updates | Write-conflict / lost-update incident count on minor-governing products | Must be ~0; any silent overwrite is a P1 |
| Commercial proof | Support/eng "please change my config" requests deflected | Proves cost leverage, not just a feature |

**Instrumentation:** write success/conflict events, dashboard-verification round-trips, support-ticket tagging for config-change requests. `[NEEDS INSTRUMENTATION]`

## 4 · Author's hard questions

| Question | Current answer |
|---|---|
| What could kill the product logic? | A lost update — a portal write clobbers a dashboard change (or vice versa) on a product governing minors. Mitigation already in the build: fresh-revision read + `if_revision` gating; conflicts surface as "reload," never silent overwrite. Trade-off: occasional reload friction, accepted over data loss. |
| How is this different from the Compliance Studio dashboard? | Same write contract, but conversational, audited, and co-located with build/preview/lifecycle. We refuse to be a divergent fork — accepted portal edits must land in the *same* Compliance Studio truth the dashboard reads. |
| Biggest trust/feasibility risk? | Two editable surfaces over one product with no stated conflict policy. This is the unresolved decision and must be made with the Compliance Studio team before positioning the portal as the management surface. |

**Blocked decisions:** Source-of-truth conflict policy (which surface wins, how drift is detected) — **owner: PDE / Compliance Studio** — needed before promoting the portal as the management surface — blocks the positioning and the "stop using the dashboard" story.

---

## Ship readout *(filled after launch)*
- **Shipped date:** TBD
- **Spec deltas:** TBD
- **Outcome readout:** TBD
- **Decision:** Keep · Iterate · Roll back · Kill
- **Learning:** TBD

---

Readiness: sharpen — the write-back mechanics largely exist and are conflict-safe; the gating issue is the unresolved portal-vs-dashboard source-of-truth decision, plus instrumentation. Resolve SoR ownership before positioning.
