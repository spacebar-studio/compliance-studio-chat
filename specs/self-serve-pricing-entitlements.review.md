BOARD REVIEW — Self-Serve Pricing & Entitlements · spec
Verdict: SHARPEN — the packaging logic is coherent and the "go-live consumes a subscription" line is defensible, but the bet is gated on the unresolved primary-buyer question, unvalidated price points, and a missing billing integration. Don't finalize tiers until the buyer is named.

The 3 questions to answer before this moves:
1. Who is the primary buyer — the self-serve wedge or the enterprise publisher? Pricing can't be designed for both at once; this is the same ambiguity that runs through the whole product.
2. Is "going Live consumes a subscription" the right paid line, or is the felt value (and therefore willingness to pay) actually in *building*? Needs funnel evidence.
3. What's the real billing dependency and who owns it (the prototype's payment is mock)?

10-point gate: 6/10. Passes 1, 3, 4, 5, 6, 9. Fails 7 (metrics uninstrumented; no billing) and leans on hard-fail risk for evidence — willingness-to-pay is asserted via placeholder numbers, which the spec correctly marks as assumptions rather than inventing.

— The board —
Cagan: The problem ("self-serve builder needs a self-serve transaction") is real and follows logically from the rest of the product. But the buyer is fuzzy: if the real money is enterprise, this whole tier ladder is solving the wrong customer's problem. Resolve the buyer first.
Doshi: Correct strategic instinct — payment at go-live, free build/test to sell the magic. The one metric is free→paid self-serve conversion; the null is "free builders never pay without sales." The guardrail (is all value extractable for free?) is the sharp question most pricing pages dodge — keep it.
Graham: Don't build the six-tier ladder before one paid action converts. The simplest version is Sandbox-free + one self-serve "go Live" purchase. Watch the funnel; let evidence, not a pricing matrix, decide the tiers.
Thiel: Pricing isn't where the 10x lives — the moat is the compliance infra and neimo, not the packaging. The risk is over-investing in pricing surface (already a six-tab modal) before demand exists. Package minimally; let the wedge prove itself before elaborating tiers.
Craft: The lovable version is a free tier generous enough that the magic is felt before a card is asked for, and a single honest upgrade moment — not a dense plan matrix. Subtract tiers and meters until they're earned.

— Synthesis —
The real fight: who is the buyer, and is payment at go-live or at build? Until the buyer is named, the tier design is premature. Lands cleanly: free Sandbox (build + Test) and one self-serve paid go-live action. Out of scope now: multi-tier ladder, neimo research metering, usage meters, self-serve Enterprise. Decision: **SHARPEN.** The one move — resolve the primary-buyer decision (shared with the whole product), then validate a single paid line with a real billing integration before building the tier ladder.
