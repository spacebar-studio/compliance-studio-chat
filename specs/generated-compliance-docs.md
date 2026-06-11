# Generated Compliance Documentation — Product Spec

| | |
|---|---|
| **Status** | Draft — recommended **deferred** (see review) |
| **Canonical** | GitHub: `specs/generated-compliance-docs.md` |
| **Execution** | Linear: [project / issue](#) — not yet created |
| **Design** | Working prototype: `~/3.0` Documentation pane (privacy add-on / FAQ / comms tips) |
| **Metrics** | `[NEEDS CLARIFICATION: no instrumentation exists yet]` |
| **Companion docs** | `specs/generated-compliance-docs.review.md` |

> **Right-size before writing.** Decision-pulse depth deliberately. The job of this spec is to articulate the bet clearly enough that *deferring* it is a decision, not an omission. It is drafted to be killed-for-now on purpose.

---

## 0 · TL;DR

For a developer who has configured a k-ID product and now has to *launch* it, this generates the rollout text they don't want to write — a privacy-policy add-on clause, a player/parent FAQ, and communication tips — pre-filled from the product's real config and grounded in k-ID's house guidance. The one reason it *could* exist: **the launch wall isn't only configuration; it's also the legal-adjacent copy (privacy updates, player notices) that a team without lawyers stalls on.** But the honest recommendation is **defer**: generating legal-adjacent text is a liability surface k-ID should not open before the core bet is proven and LPR has defined what is safe to auto-generate. The smallest *defensible* version, if ever pursued, is a single clearly-labeled draft ("template, not legal advice") behind LPR guardrails — and even that waits.

## 1 · Why

Configuration gets a product *compliant*; documentation gets it *launchable*. Developers still need to update a privacy policy and explain age verification to players and parents. It's a real gap — but it's also the part where being wrong, or being *relied upon*, creates legal exposure for both the developer and k-ID.

| Question | Answer |
|---|---|
| **Customer / user** | The same developer/PM, at the launch step, without an in-house legal team. |
| **Moment of pain** | Post-configuration, pre-launch: they must produce privacy-policy language and player/parent notices and don't know what to write. |
| **Current workaround** | Copy from other apps, ask outside counsel, or ship weak/boilerplate notices. |
| **Evidence** | Repo evidence: the prototype already generates privacy add-on / FAQ / comms from templates + config. `[NEEDS CLARIFICATION: no evidence developers want k-ID to generate this, and no evidence the generated text is legally sufficient for any jurisdiction.]` |
| **Why now** | **Arguably not now.** The core bet (conversational setup) is unproven, and this adds legal surface. Timing argues for *later*, not sooner. |
| **Commercial unlock** | Weak: **satisfaction** (completes the rollout package). It does not land new customers or unlock expansion on its own. |
| **Prioritization signal** | Satisfaction / minor strategic option value — low priority relative to every other bet in the set. |
| **Who is excluded** | Anyone needing jurisdiction-specific legal language that must be signed off — i.e. most serious cases. That belongs to LPR/counsel, not a generator. |

## 2 · What — in and explicitly out

If pursued, the shape is a generator that turns the product's config into clearly-labeled *draft* documents the developer reviews and adapts. The dominant design constraint is liability framing, not generation quality.

| In (only if pursued) | What it means | Explicitly out |
|---|---|---|
| Draft privacy-policy add-on from config | A reviewable clause, labeled "template, not legal advice" | Auto-publishing legal text anywhere |
| Player/parent FAQ + comms tips | Plain-language explainer drafts | Jurisdiction-specific legal conclusions without LPR |
| Copy / download for the developer to adapt | Developer owns and edits the output | Representing output as compliant or sufficient |

**Smallest *defensible* v1 (still deferred):** One document type — the privacy-policy add-on — generated from config, unmistakably framed as a reviewable draft, shipped only after LPR defines the safe envelope. Until the core bet proves out and LPR signs off, the right v1 is **not shipping this**.

**Dependencies / constraints that matter:** LPR sign-off on what is safe to auto-generate and how it must be framed (hard gate); liability/disclaimer model; depends on config existing (other specs). Opportunity cost: every hour here is an hour not spent proving the core bet.

## 3 · Hypothesis + metrics

**Hypothesis:** Default belief is that generated legal-adjacent text is either *unused* (developers don't trust it) or *dangerous* (developers over-trust it and ship it as-is). It is worth building only if developers adopt the drafts as a starting point **and** LPR confirms the output is safe to offer.

| Test | Metric | What working means |
|---|---|---|
| Drafts are used as a starting point | % of generated docs adopted/edited (not ignored, not shipped verbatim) | Healthy middle = useful; ignored = no demand; verbatim = liability |
| Guardrail: legally safe to offer | LPR review: % of generated docs safe to offer at all | Must clear a high bar *before* this ships; below it → do not ship |
| Commercial proof | Marginal at best | Not a monetization driver; treat as satisfaction only |

**Instrumentation:** generation/use/edit events, LPR safety review outcome. `[NEEDS INSTRUMENTATION + LPR review]`

## 4 · Author's hard questions

| Question | Current answer |
|---|---|
| What could kill the product logic? | Liability — offering legal text that is wrong, or that a developer relies on. This is exactly why the recommendation is kill-for-now: revisit only with an LPR-defined envelope, after the core bet is proven. |
| How is this different from asking any LLM to draft a privacy policy? | It's grounded in the product's real config + k-ID house guidance — but that advantage does **not** outweigh the liability and priority case today. Honest answer: not different enough, yet, to justify the risk. |
| Biggest risk? | Two at once: trust/legal exposure, and opportunity cost — building rollout polish before the core belief is tested is surface ahead of proof. |

**Blocked decisions:** Whether k-ID should generate *any* legal-adjacent text at all — **owner: LPR / Exec** — needed before this is more than a clearly-labeled draft tool — blocks the entire bet.

---

## Ship readout *(filled after launch)*
- **Shipped date:** N/A — deferred
- **Spec deltas:** TBD
- **Outcome readout:** TBD
- **Decision:** Keep · Iterate · Roll back · **Kill (for v1)**
- **Learning:** TBD

---

Readiness: kill-for-now — the bet is articulated and real, but it is over-scoped for v1, weak on commercial unlock, and gated on an LPR liability decision. Revisit as a v2 candidate only after the core bet proves out and LPR defines the safe envelope.
