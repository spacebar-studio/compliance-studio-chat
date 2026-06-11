# Conversational Compliance Setup — Product Spec

| | |
|---|---|
| **Status** | Draft |
| **Canonical** | GitHub: `specs/conversational-compliance-setup.md` |
| **Execution** | Linear: [project / issue](#) — not yet created |
| **Design** | Working prototype: `~/3.0` (localhost:4044) builder chat |
| **Metrics** | `[NEEDS CLARIFICATION: no instrumentation exists yet]` |
| **Companion docs** | `specs/conversational-compliance-setup.review.md` |

> **Right-size before writing.** Standard Product Spec depth. This is a 0→1, trust-sensitive bet, so the hard questions carry as much weight as the What.

---

## 0 · TL;DR

For developers integrating k-ID who do **not** have a dedicated compliance or legal function, this lets them describe their product in plain language and get a real, configured k-ID compliance setup — compliance baseline, registered permissions, and per-jurisdiction overrides — written live to Compliance Studio via MCP, grounded in neimo's regulatory intelligence. The one reason this should exist: **compliance configuration is the hardest, most-deferred step of adopting k-ID, and it is exactly the step an agent grounded in neimo (200+ jurisdictions) plus the Compliance Studio write contract can do better than a human reading the law cold.** It deserves to be a product, not bespoke solutions-engineering, because every customer hits the same wall. The smallest shaped change: one chat that produces a *Draft* product with a defensible baseline and permissions for the developer's named launch markets — reviewed, never auto-promoted to Live.

## 1 · Why

Integrating k-ID is two jobs: wiring the SDK (well-trodden) and *deciding what the compliance configuration should be* for your audience and markets. The second job is where launches stall. Today that decision is made by k-ID solutions engineering + LPR doing bespoke setup per customer, or by the developer guessing in the Compliance Studio dashboard. An agent that already knows the regulatory surface can collapse that from a multi-week, human-gated exercise into a conversation.

| Question | Answer |
|---|---|
| **Customer / user** | Developers/PMs at small-to-mid game, social, AI, or EdTech teams adopting k-ID without an in-house compliance specialist. |
| **Moment of pain** | At integration time they must produce a jurisdiction-aware compliance config and cannot — they don't know which rules apply to a "teen shooter with paid loot boxes in BR/UK/AU." They stall, open a support thread, or ship something unsafe. |
| **Current workaround** | k-ID solutions eng + LPR do bespoke per-customer setup; or the dev hand-configures the dashboard by guessing; or the launch waits. `> [assumption — confirm with GTM/Solutions]` |
| **Evidence** | `[NEEDS CLARIFICATION: no demand evidence cited. This bet is currently build-driven. Need: # of onboardings requiring eng/LPR setup, average setup time, support-thread volume on "what should I configure".]` |
| **Why now** | The regulatory surface is expanding fast (UK OSA/AADC, Brazil ECA Digital, Australia SMMA, US state laws), making manual configuration harder every quarter — *and* agentic AI grounded in a maintained KB (neimo) can now do the read-the-law step credibly. |
| **Commercial unlock** | **Cost leverage** (removes bespoke solutions-eng hours per customer) and **growth** (lets smaller/mid devs self-serve onboarding that previously needed white-glove). Secondary: faster time-to-live = faster activation. |
| **Prioritization signal** | Growth + cost leverage. This is the wedge that makes k-ID adoptable without human onboarding. |
| **Who is excluded** | Enterprises that contractually require human LPR-authored setup; customers needing bespoke per-jurisdiction policy code. Not v1. |

## 2 · What — in and explicitly out

The product shape is a build chat (the Studio Assistant) that turns a product description into real Compliance Studio writes, with every write shown as an auditable receipt and a live preview of the resulting end-user experience. The assistant **proposes and applies a reviewed draft**; it does not make final legal calls or publish to Live.

| In | What it means | Explicitly out |
|---|---|---|
| Chat-driven product create + configure | Dev describes the product; assistant creates it in Compliance Studio and configures it | AI auto-publishing to **Live** (stays a human, dashboard-only gate) |
| neimo-grounded baseline + per-jurisdiction overrides | Compliance baseline and market overrides derived from neimo, not guessed | AI issuing **final legal interpretations** without LPR review |
| Permission registration with real names | Registers the product's actual permissions (e.g. loot boxes, targeted ads, chat) | Bespoke per-customer policy code or custom engine rules |
| Auditable write receipts | Every MCP write (`save_product`, `set_compliance_baseline`, `save_jurisdiction`, `save_permissions`) appears as a receipt | Migrating existing customers' live configs |

**Smallest useful v1:** One developer, one product, their named launch markets → the assistant produces a *Draft* with a compliance baseline, registered permissions, and 2–3 per-market overrides; every change is a visible MCP receipt; nothing is promoted past Test without a human. Success is measured by how much of the AI-generated config survives review unchanged.

**Dependencies / constraints that matter:** Compliance Studio MCP write contracts (`save_*`, `set_compliance_baseline`, `promote`); neimo coverage and accuracy for the named markets; **the legal-accountability model is an open blocker** (below); output must be framed as a reviewed draft, not legal advice.

## 3 · Hypothesis + metrics

**Hypothesis:** The default belief is that developers will **not** trust or keep AI-generated compliance config — they'll redo it by hand or ignore it. This is proven wrong if a meaningful share of AI-created products are pushed to Test with the AI baseline substantially intact *and* pass an LPR spot-check.

| Test | Metric | What working means |
|---|---|---|
| Devs keep the AI config | % of AI-generated baselines pushed to Test with < X material edits | Keep if high; iterate if devs heavily rewrite; rollback if they bypass to the dashboard |
| Guardrail: config is correct | LPR spot-check error rate on AI baselines | Must stay under threshold; above it → human-in-loop becomes mandatory pre-Test |
| Commercial proof | Solutions-eng hours per onboarding vs. baseline; # of onboardings completed with no eng touch | Proves this is product (self-serve) rather than a demo |

**Instrumentation:** Write receipts already exist in the build. Needs adding: an "AI baseline accepted vs. edited" event, an LPR review queue/outcome record, and an onboarding-time measure. `[NEEDS INSTRUMENTATION]`

## 4 · Author's hard questions

| Question | Current answer |
|---|---|
| What could kill the product logic? | Liability. If the AI mis-sets a jurisdiction and a child is exposed or a customer is fined, k-ID's exposure is unacceptable. v1 keeps LPR in the loop before any Live path and frames all output as a *reviewed draft, not legal advice*. Trade-off: less "magic," more trust — accepted deliberately. |
| How is this different from the existing Compliance Studio dashboard? | The dashboard assumes you already know *what* to configure; this *produces* the configuration from a plain-language product description grounded in neimo. We refuse to ship a chat wrapper over the same forms — the value is the reasoning, not the input method. |
| Biggest trust/feasibility risk? | neimo accuracy per market and the assistant faithfully translating it into the Studio contract. Mitigation: every write is an auditable receipt; LPR spot-checks; start with high-coverage markets. |

**Blocked decisions:** Legal-accountability + LPR-in-the-loop model — **owner: LPR** — needed before any Live-adjacent claim — blocks the go-live story for AI-generated config.

---

## Ship readout *(filled after launch)*
- **Shipped date:** TBD
- **Spec deltas:** TBD
- **Outcome readout:** TBD
- **Decision:** Keep · Iterate · Roll back · Kill
- **Learning:** TBD

---

Readiness: sharpen — core bet and differentiation are clear; demand evidence, a trust metric, and the LPR accountability decision are missing.
