BOARD REVIEW — Live Preview of Real End-User Surfaces · spec
Verdict: SHIP (scoped) — lowest-risk, highest-delight bet in the set, and the trust mechanism the headline bet leans on. Ship the single age-gate render first; resist shipping the whole device/dark/FC/all-demo-types surface before it's earning.

The 3 questions to answer before this moves:
1. What is the v1 cut — is it just the real age-gate widget in a phone frame, or the full device/dark-mode/Family-Connect/all-demo-types surface already built?
2. How do we guarantee the preview is truthful (renders the real hosted widget, never a reimplementation) and catch divergence?
3. What's the conversion metric that proves it changes behavior (configure → push-to-Test for preview-users vs. not)?

10-point gate: 8/10. Passes 1–6 and 9. Strong on scope discipline (6). Fails 7 (metrics defined but not instrumented) and 10 (no acceptance addendum yet — fine until build handoff). No hard fails. The one soft spot mirrors the rest of the portfolio: demand evidence is asserted from internal feedback, not customers.

— The board —
Cagan: Real and well-placed — it answers "what will my users actually see," which is the value-risk of the whole builder. The risk is feasibility-of-truthfulness, not desirability. Keep it rendering the real widget; the moment it's a mock it becomes a liability.
Doshi: This is leverage, not busywork: it's the proof surface for conversational-setup and a sales asset at once. One metric — configure→push-to-Test conversion lift. The trap is measuring "previews rendered" (vanity) instead of behavior change.
Graham: People plausibly want this badly (seeing is believing), and the simplest version — one real widget in a frame — already tests the truth. Do not gold-plate device switching, dark mode, and FC listing before the single render proves it matters.
Thiel: Not 0→1 on its own and not a moat — anyone can iframe a widget. Its 10x only exists *coupled* to the configured product (your key, your config, your markets). Frame it as the inspection layer of the platform, not a standalone preview tool.
Craft: This is the most lovable surface in the product — the "oh, that's exactly what a 12-year-old in the UK sees" moment. Protect it by subtracting: kill propagation flicker and any state that reads as broken; truthfulness and immediacy are the whole craft.

— Synthesis —
The real fight: scope, not existence. Everyone agrees it should exist; the discipline is shipping the smallest truthful render before the additive chrome. Lands cleanly: the real Test-env age-gate widget, the product's own key, flow-aware params. Out of scope for v1: every demo type, device matrix, dark mode, FC listing — all additive once the core render proves conversion. Decision: **SHIP (scoped).** The one move — instrument configure→push-to-Test conversion and a "preview mismatch" report, so truthfulness and impact are measured from day one.
