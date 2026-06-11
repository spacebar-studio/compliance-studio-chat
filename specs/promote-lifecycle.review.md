BOARD REVIEW — Promote Lifecycle (Draft → Test → Review → Live) · spec
Verdict: SHARPEN — the right shape and the constraints are honest, but the bet is currently gated on a correctness fix that is only verified on paper, and on instrumentation that doesn't exist. It's an enabler, so rank it under the bets it unblocks.

The 3 questions to answer before this moves:
1. Is the save-before-promote + poll-until-reflected fix actually verified in a live token'd session (the stale-push bug)? Until then, "push to Test" trust is unproven.
2. What guarantees zero false-Live states across the UI, given Live is dashboard-only by platform constraint?
3. How do we detect drift between the portal's local lifecycle state and Compliance Studio truth?

10-point gate: 7/10. Passes 1–6 and 9 (the `promote` contract and the test/review-only constraint are named precisely). Fails 7 (metrics not instrumented) and 10 (no acceptance addendum, fine pre-handoff). No hard fails — center of gravity is correct (this is an enabler, not framed as a growth feature) and the no-go (no portal→Live) is explicit.

— The board —
Cagan: This is a real problem dressed plainly — config that governs minors must be stageable and reversible. The risk is feasibility/correctness, not desirability. The honest framing (Live is human-gated) is a strength, not a limitation.
Doshi: Correctly identified as leverage-for-others, not a standalone bet — it unblocks conversational-setup and live-preview. The one metric is push-to-Test trustworthiness; the null is "developers bypass to the dashboard." Don't let it accrete environment features before that metric is green.
Graham: Nobody asks for a "lifecycle" by name — they ask to "change something safely and see it." Keep the v1 to exactly that: one reliable push-to-Test. Review submission and per-stage version visualization are additive, not the proof.
Thiel: Not a moat and not 10x by itself; its value is that it makes the platform trustworthy enough to use fast. The genuinely differentiated, defensible call is *refusing* to fake Live — that honesty is the contrarian move in a category full of dashboards that lie about state.
Craft: The craft here is invisible-when-right: a promote that always reflects reality and never claims a false state. The single most lovable detail is the opposite of a feature — the preview that updates exactly when it should, and a Live step that tells the truth.

— Synthesis —
The real fight: is this a feature or plumbing? It's plumbing, and the spec correctly treats it that way — so the discipline is correctness over surface. Lands cleanly: confirmed-only Test promotion + honest Live handoff. Out of scope now: elaborate per-stage version UI, automation of Review/Live. Decision: **SHARPEN.** The one move — verify save-before-promote + poll-until-reflected in a real token'd session and instrument push-to-Test trustworthiness; the lifecycle isn't real until that one number is green.
