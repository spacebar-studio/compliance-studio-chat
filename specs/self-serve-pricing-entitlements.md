# Self-Serve Pricing & Entitlements — Product Spec

| | |
|---|---|
| **Status** | Draft |
| **Canonical** | GitHub: `specs/self-serve-pricing-entitlements.md` |
| **Execution** | Linear: [project / issue](#) — not yet created |
| **Design** | Working prototype: `~/3.0` Plan modal + tier gating + product-subscription inventory |
| **Metrics** | `[NEEDS CLARIFICATION: no instrumentation exists yet]` |
| **Companion docs** | `specs/self-serve-pricing-entitlements.review.md` |

> **Right-size before writing.** Standard Product Spec. The weight is viability (willingness-to-pay) and packaging logic, not UI.

---

## 0 · TL;DR

For a developer adopting k-ID without a sales conversation, this packages the product into self-serve tiers — a free **Sandbox** to build and test, paid tiers that unlock Live, and a **product-subscription inventory** that gates going live — with in-portal upgrade. The one reason it should exist: **"turn this into a legit product" means a self-serve commercial motion; without packaging and a go-live gate, the builder is a great demo that can't transact.** It should be productized (not bespoke quotes) because the wedge audience — smaller/mid developers — won't wait for a sales cycle. The smallest shaped change: a free Sandbox that lets anyone build + push to Test for free, and exactly one paid action — acquiring a product subscription to take a product Live — handled self-serve.

## 1 · Why

The conversational builder's whole promise is removing humans from onboarding. Pricing has to match: if going live requires a sales call, the self-serve thesis breaks. The model needs a generous free build/test tier (so the magic is felt before payment) and a clear paid line at the moment of real value — going Live.

| Question | Answer |
|---|---|
| **Customer / user** | Self-serve developers/PMs at small-to-mid teams; the buyer is often the same person who builds. |
| **Moment of pain** | They've built and tested a product, want to go Live, and today that requires a commercial conversation with k-ID. |
| **Current workaround** | Sales-led contracting for every customer regardless of size. |
| **Evidence** | `[NEEDS CLARIFICATION: no willingness-to-pay evidence cited. The tier names/limits in the prototype are placeholders mapped to k-ID's real pricing intent, not validated price points — confirm with GTM/Finance.]` |
| **Why now** | A self-serve builder only pays off if it has a self-serve commercial motion; building the funnel without the transaction strands the value. |
| **Commercial unlock** | **Packaging / monetization** directly: converts free builders into paid go-lives, and creates expansion via product-subscription inventory. |
| **Prioritization signal** | Packaging/monetization. This is the bet that makes "legit product" literally true. |
| **Who is excluded** | Enterprise/large publishers who will remain sales-led (Enterprise tier → "talk to sales"); v1 doesn't try to self-serve them. |

## 2 · What — in and explicitly out

The shape is a tier ladder (Sandbox free → paid tiers → Enterprise sales-led) where the gating action is **going Live consumes a product subscription**. Build and Test are free to maximize felt value before payment.

| In | What it means | Explicitly out |
|---|---|---|
| Free Sandbox: build + push to Test | Anyone can create, configure, and preview against Test at no cost | Free Live publishing |
| Product-subscription inventory gates go-live | Taking a product Live consumes an available subscription slot | Per-seat or per-API-call metering as the primary model (v1) |
| Self-serve upgrade for the wedge tiers | Card-based upgrade in-portal (Concierge); no sales call | Self-serve Enterprise (stays "talk to sales") |
| Honest tier→capability gating | Each tier's real limits are enforced and legible | Inventing entitlements the backend can't enforce |

**Smallest useful v1:** Free Sandbox (build + Test, no card) + exactly one paid action: acquire a product subscription to take a product Live, self-serve by card. Everything else (multiple tiers, neimo research metering, usage meters, six-tab plan modal) is additive and should follow willingness-to-pay evidence.

**Dependencies / constraints that matter:** Real billing integration (the prototype's payment is mock — out of scope here, but a hard dependency before this is real); entitlement enforcement must be backed by the actual platform, not just portal-side gating; pricing numbers require GTM/Finance validation. `[NEEDS CLARIFICATION: billing system owner]`

## 3 · Hypothesis + metrics

**Hypothesis:** Default belief is that free builders won't convert to paid go-lives self-serve. Proven wrong if a meaningful share of products that reach Test convert to a paid Live subscription without a sales touch.

| Test | Metric | What working means |
|---|---|---|
| Free→paid self-serve conversion | % of Test-stage products that self-serve-acquire a Live subscription | Keep if conversion clears the threshold; iterate the gate/packaging if low |
| Guardrail: free tier isn't cannibalized | Share of value extracted entirely within free Sandbox without ever needing Live | If most value is free-only, the paid line is in the wrong place |
| Commercial proof | Self-serve ARR / # of no-touch go-lives | Proves a self-serve motion exists, not just a pricing page |

**Instrumentation:** funnel events (create → Test → upgrade attempt → paid Live), subscription inventory consumption, churn on subscriptions. `[NEEDS INSTRUMENTATION + billing integration]`

## 4 · Author's hard questions

| Question | Current answer |
|---|---|
| What kills the logic? | If the real buyer for k-ID is always a large publisher with a sales motion, self-serve pricing is theater. Answer: v1 explicitly serves the *smaller/mid* wedge and leaves Enterprise sales-led — but this depends on resolving the unresolved "who is this for" question across the whole product. |
| Is "go-live consumes a subscription" the right paid line? | It places payment at the moment of real value (production use of compliance infra) and keeps build/test free to sell the magic. The risk is that the felt value is in *building*, not *going live* — if so, the line moves. Needs funnel evidence. |
| Biggest viability risk? | Willingness-to-pay at the placeholder price points is unproven, and there is no billing integration yet. Both are gating; treat current numbers as assumptions. |

**Blocked decisions:** Primary buyer (self-serve wedge vs. enterprise) — **owner: GTM/Exec** — needed before pricing is finalized — blocks the packaging model. Billing integration — **owner: Eng** — needed before any real transaction.

---

## Ship readout *(filled after launch)*
- **Shipped date:** TBD
- **Spec deltas:** TBD
- **Outcome readout:** TBD
- **Decision:** Keep · Iterate · Roll back · Kill
- **Learning:** TBD

---

Readiness: sharpen — packaging logic is coherent, but it's gated on the unresolved primary-buyer decision, unvalidated price points, and a real billing dependency. Do not finalize tiers before those land.
