# Compliance Studio 3.0 — Product Spec Decomposition

> **Real-world test of Product Spec Builder v0.9 Preview — not canon.** This is a decomposition pass over the working 3.0 prototype using Mike's PSB harness (template + 10-point gate + Review Board). The decomposition itself is a proposal for discussion. Per the harness rule, **no evidence is invented**: anywhere we lack real demand data, a metric baseline, or a decision, it's marked `> [assumption — confirm]` or `[NEEDS CLARIFICATION: owner/date]`. Those marks are the point — they show where product judgment is still soft.

## How to read this

- Each substantive bet has **two artifacts**: `specs/<slug>.md` (the Product Spec) and `specs/<slug>.review.md` (the 10-point gate + Board verdict). Reviews are kept out of the spec bodies.
- Drafted from the 3.0 codebase + this build history, not from a customer interview. That is itself the headline weakness (see below).

## Product center (the whole thing)

> The **reusable product** is a self-serve, conversational surface that turns "describe your product" into a real, configured, previewable, shippable k-ID compliance setup (compliance baseline + permissions + per-jurisdiction overrides) written live to **Compliance Studio** via MCP.
> The **design partner / proof case** is the seeded demos (Aniimo, Skyforge, Pixie, Cartly) — and, critically, a *real* first design-partner developer that does not yet exist in the evidence. `[NEEDS CLARIFICATION: named design partner — GTM/owner]`
> The **implementation dependencies** are the Compliance Studio MCP write contracts, the neimo MCP, the k-ID game-api widget endpoints, and the Anthropic MCP connector.
> The **launch milestone** is Mike's ask: turn the 3.0 prototype into a legit product.

The single most important discipline this decomposition enforces: **do not let the prototype's surface area (panes, lifecycle visualizations, doc generation, pricing tabs) become the product before the core bet — that developers want AI to configure their compliance — is proven.**

## The atomic specs

| # | Spec | The bet, in one line | Prioritization signal | Provisional board verdict | Status |
|---|---|---|---|---|---|
| 1 | [`conversational-compliance-setup`](conversational-compliance-setup.md) | Describe your product in chat → a real, neimo-grounded compliance config written live to Compliance Studio. | Growth + cost leverage | **SHARPEN** — no demand evidence, no metric, unresolved legal-accountability gate. | Drafted |
| 2 | [`live-preview-real-surfaces`](live-preview-real-surfaces.md) | A device-framed preview of the *actual* k-ID end-user widgets, rendered against the product's own test key as you build. | Satisfaction → growth (conversion) | **SHIP (scoped)** — lowest-risk, the real differentiator; trim adjacent surface. | Drafted |
| 3 | [`promote-lifecycle`](promote-lifecycle.md) | Draft → Test → Review → Live with confirmed-only promotion; Live stays a human, dashboard-only gate. | Risk/compliance-debt + satisfaction | **SHARPEN** — correctness (push-to-test) + the Live boundary need to be airtight. | Drafted |
| 4 | [`self-serve-pricing-entitlements`](self-serve-pricing-entitlements.md) | Tiered plans + product-subscription inventory that gates go-live; self-serve upgrade. | Packaging / monetization | **SHARPEN** — willingness-to-pay and the metering model are unproven. | Drafted |
| 5 | [`editable-system-of-record`](editable-system-of-record.md) | The config inspector mirrors *and writes back to* Compliance Studio — the portal is the system of record, not a read-only view. | Satisfaction + cost leverage | **SHARPEN** — drift risk; "is the portal or the dashboard the source of truth?" is unresolved. | Drafted |
| 6 | [`generated-compliance-docs`](generated-compliance-docs.md) | Generate privacy-policy add-on / player+parent FAQ / comms tips, grounded in real disclosures. | Satisfaction | **KILL (for v1)** — over-scoped; adds legal surface before the core bet is proven. | Drafted |

All six bets are now drafted as full spec + review pairs. `generated-compliance-docs` is drafted with a **KILL-for-now** verdict on purpose — the spec exists so the deferral is a decision, not an omission.

---

## Where the product judgment is weak, ambiguous, or over-scoped

This is Mike's explicit ask. Sharp version:

### Weak (evidence & conviction)
- **No demand evidence exists anywhere.** The entire 3.0 build is build-driven, not customer-driven. We have zero cited proof that a developer wants to configure compliance *conversationally* instead of in the existing Compliance Studio dashboard. Every spec's "Evidence" row is currently an assumption. This is the biggest hole. `[NEEDS CLARIFICATION: who pulled for this — GTM]`
- **No metrics or instrumentation exist for any surface.** There is no onboarding-time baseline, no activation metric, no support-deflection number, no "AI baseline accepted vs. edited" event. We currently cannot tell whether *any* of this works. Every hypothesis below is falsifiable only on paper.
- **"Why now / 10x vs. the existing dashboard" is asserted, not argued.** Conversational is *nicer*. The case that it's 10x (neimo as live 200-jurisdiction intelligence + the Studio write contract) is real but unwritten; without it this reads as a 10% UX upgrade.

### Ambiguous (center of gravity & undecided one-way doors)
- **Who is this really for?** The prototype simultaneously serves indie self-serve developers *and* enterprise publishers (org/member management, 50-product portfolios, "talk to sales", enterprise tier). That's two products with different buyers, motions, and trust bars. Until a primary buyer is chosen, scope and pricing stay fuzzy.
- **Accountability for AI-applied compliance config is undefined.** When the assistant sets a jurisdiction baseline and it's wrong — a child is exposed, a customer is fined — who is liable, k-ID or the developer? Is LPR in the loop before Test/Live? Is output framed as a *reviewed draft* or as advice? This is a one-way-door trust question with no current answer, and it gates the whole headline bet.
- **Is the portal or the Compliance Studio dashboard the system of record?** Config edits write to the portal; Live publishing is dashboard-only. Two surfaces, one truth, no stated contract.

### Over-scoped (surface before proof)
- **The prototype is already built like a finished product.** Multi-pane workspace, repeated lifecycle-bar redesigns, panel tonality, doc generation, Family Connect listing builder, SDK download, engine-update notifications, AI-activity monitoring, a six-tab pricing modal — most of this is being *polished* before the core belief is tested. Right instinct for a sales demo; wrong order for a v1 that needs to *learn*.
- **`generated-compliance-docs` and the Family Connect listing builder are premature.** Each is plausible but adds product (and legal) surface a v1 doesn't need to test the core bet. Defer both.
- **Heavy craft investment on surfaces that may not survive first contact with demand** (lifecycle visuals, sort dropdown, icon passes). Worth it for a demo; a v1 should spend that effort on instrumentation and one real design partner instead.

## Recommended sequence — the one move that makes ten easier

**Pick one design partner and one primary buyer, then run the smallest end-to-end loop — conversational setup → live preview → push to Test — with LPR in the loop and instrumentation on.** Prove that an AI-generated baseline is *trusted* and *kept*. Everything else (pricing, generated docs, FC builder, enterprise console, the editable SoR contract) waits on that signal. If the AI config isn't trusted, none of the surrounding surface matters; if it is, the surface gets built against real evidence instead of taste.
