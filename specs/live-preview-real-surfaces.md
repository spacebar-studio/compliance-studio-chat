# Live Preview of Real End-User Surfaces — Product Spec

| | |
|---|---|
| **Status** | Draft |
| **Canonical** | GitHub: `specs/live-preview-real-surfaces.md` |
| **Execution** | Linear: [project / issue](#) — not yet created |
| **Design** | Working prototype: `~/3.0` preview pane (device frame + flow-aware params) |
| **Metrics** | `[NEEDS CLARIFICATION: no instrumentation exists yet]` |
| **Companion docs** | `specs/live-preview-real-surfaces.review.md` |

> **Right-size before writing.** Standard Product Spec. This is the lowest-risk, highest-delight bet; the discipline here is *scope*, not trust.

---

## 0 · TL;DR

For a developer configuring a k-ID product, this renders the **actual** k-ID end-user surfaces — age gate, parental consent, AgeKit verification methods, Family Connect listing — inside a device frame, against the product's own test key, updating as the config changes. The one reason it should exist: **compliance config is invisible until a real user hits it, and "I can't see what my players will experience" is the friction that makes developers distrust the setup.** Seeing the real widget (not a mock) against your real key turns an act of faith into an act of inspection. Smallest shaped change: the configured product's real test-environment widget rendered in a phone/tablet/web frame, with only the parameters the chosen flow actually uses.

## 1 · Why

Every other part of the builder is abstract (baselines, permissions, jurisdictions). The preview is where it becomes concrete: the developer sees the exact age gate a 12-year-old in the UK will see. This is both the trust mechanism for conversational-compliance-setup and the demo magic that sells the product.

| Question | Answer |
|---|---|
| **Customer / user** | The same developer/PM configuring the product; also k-ID GTM using it as a live demo surface. |
| **Moment of pain** | After configuring, the dev has no way to know what the end-user experience actually looks like without wiring the SDK into a real build and testing by hand. |
| **Current workaround** | Integrate the SDK into a test build and manually trigger flows; or trust the config blind. |
| **Evidence** | `[assumption — confirm]` The "Lovable-style live preview" is the most-praised part of the prototype in this build's own feedback loop, but no external customer evidence is cited. `[NEEDS CLARIFICATION: GTM]` |
| **Why now** | The widgets are already hosted and generatable via the game-api (`/widget/generate-*-url`, `/age-verification/perform-*`); rendering them in-portal is now a thin layer, not new infrastructure. |
| **Commercial unlock** | **Satisfaction → growth**: reduces "will this actually work?" friction at the point of adoption and doubles as a sales/demo asset. Increases activation/conversion from configure → push-to-test. |
| **Prioritization signal** | Satisfaction with a direct line to growth (conversion). Cheaper and lower-risk than the headline bet. |
| **Who is excluded** | Surfaces k-ID does not host as a renderable widget; deep native-SDK behaviors that only exist in-app. |

## 2 · What — in and explicitly out

The shape is a device-framed iframe rendering the real generated widget for the selected demo type, plus a **flow-aware** parameter sheet that shows only the inputs that flow consumes (e.g. Mega Widget = type + jurisdiction; Facial Age = + thresholds).

| In | What it means | Explicitly out |
|---|---|---|
| Real hosted widget in a device frame | The product's actual test-env widget, not a mockup; phone/tablet/web + light/dark | Faithful pixel simulation of widgets k-ID doesn't host |
| Flow-aware parameters | Only the params the chosen flow uses are shown | A settings panel exposing every possible API field |
| Renders against the product's own key | Uses the product's resolved test key; no key entry in build mode | A general API playground / key-management console |
| Family Connect listing preview | Parent-facing listing rendered from config | A full parent-portal simulator |

**Smallest useful v1:** The created product's real Test-environment age-gate widget, rendered in a phone frame against its own test key, that re-renders within seconds of a config change reaching Test. Everything else (device switching, dark mode, FC listing, all demo types) is additive.

**Dependencies / constraints that matter:** Depends on the config actually being in the Test environment (couples to `promote-lifecycle`); the embeddable widget currently has **no caller-driven dark mode** (preview chrome themes regardless); test-env propagation latency means the preview must re-fetch over a window, not once.

## 3 · Hypothesis + metrics

**Hypothesis:** Default belief is that the preview is a nice-to-have that doesn't change behavior. Proven wrong if developers who use the preview push to Test (and onward) at a materially higher rate than those who don't, and if GTM closes/advances deals using it.

| Test | Metric | What working means |
|---|---|---|
| Preview drives confidence to ship | Configure → push-to-Test conversion, preview-users vs. non-users | Keep if preview-users convert higher |
| Guardrail: preview is truthful | Rate of "preview didn't match the real widget" reports | Above threshold → preview is lying, fix or pull |
| Commercial proof | Mentions/usage in won deals or demos (qualitative GTM readout) | Proves it's a product/sales asset, not decoration |

**Instrumentation:** preview-render events, push-to-test conversion, a "preview mismatch" report path, GTM qualitative log. `[NEEDS INSTRUMENTATION]`

## 4 · Author's hard questions

| Question | Current answer |
|---|---|
| What kills the logic? | If the preview ever diverges from what the real end user sees, it does more harm than good — it manufactures false confidence. Mitigation: render the *real* hosted widget, never a reimplementation; treat any mismatch as a P1. |
| How is this different from a generic API playground? | It is scoped to the product you're building, uses your own key automatically, and shows only flow-relevant params — it's an inspection of *your* configured experience, not a sandbox to call endpoints. |
| Biggest usability risk? | Propagation latency makes a fresh config look "not updated," reading as broken (this exact bug appeared in the build: a push looked fake because the preview stopped re-fetching too soon). Mitigation: re-fetch over a window / poll until changed. |

**Blocked decisions:** None. (Depends on `promote-lifecycle` for "config is in Test," but that's a dependency, not a blocker.)

---

## Ship readout *(filled after launch)*
- **Shipped date:** TBD
- **Spec deltas:** TBD
- **Outcome readout:** TBD
- **Decision:** Keep · Iterate · Roll back · Kill
- **Learning:** TBD

---

Readiness: async-ready — lowest-risk bet; the only gaps are instrumentation and trimming v1 to the single age-gate render before the additive surface.
