# Product

## Register

product

## Users

Developers and PMs at small-to-mid game, social, AI, and EdTech teams adopting k-ID without an in-house compliance specialist. They sit at integration time with the SDK half-wired and a launch blocked on one question they cannot answer: "what should the compliance configuration be for my audience and markets?" Secondary users: k-ID LPR/admins reviewing drafts, and GTM using the live preview as a demo surface.

## Product Purpose

Compliance Studio turns "describe your product" into a real, configured, previewable, shippable k-ID compliance setup: a compliance baseline, registered permissions, and per-jurisdiction overrides, written live via MCP with every write shown as an auditable receipt. The end-to-end v1 loop is: conversational setup → live preview of the real end-user surface → push to Test → human-gated Review → Live (dashboard-only, never from the portal). Success means an AI-generated baseline is trusted and kept: pushed to Test with few material edits, passing LPR spot-check.

## Brand Personality

Precise, calm, honest. The interface of a system that governs children's experiences: it never overstates what it knows, never claims a state the server has not confirmed, and frames every AI output as a reviewed draft, not legal advice. Confidence comes from receipts and inspection, not from polish theater.

## Anti-references

- AI-chat slop: purple gradients, glowing orbs, "magic" framing around the assistant.
- Dashboards that lie about state: optimistic "Deployed!" toasts before the server confirms, fake progress.
- Six-tab pricing modals and dense entitlement matrices (the prototype's own over-scoped Plan modal is the anti-reference).
- Legal-document generators and anything that reads as legal advice.
- Generic admin-template aesthetics: identical card grids, hero metrics, sidebar stuffed with unproven surface.

## Design Principles

1. **Trust is the product.** Every write is a visible, auditable receipt. State advances only when Compliance Studio confirms it. No optimistic UI on anything that touches compliance truth.
2. **Honest over magic.** The assistant proposes a reviewed draft and says so. Live is a human, dashboard-only gate and the portal says that plainly instead of faking a publish.
3. **Seeing is believing.** Config is abstract until a real user hits it. The preview is the inspection layer: the actual end-user surface, the product's own test key, re-fetched until it truthfully reflects the latest push.
4. **Smallest loop, fully working.** Describe → draft → preview → Test, end to end, before any adjacent surface. No feature exists here that the specs marked as deferred.
5. **Invisible correctness.** Save-before-promote, poll-until-reflected, conflict-safe writes that surface "reload" instead of clobbering. The craft is only noticed when it is missing.

## Accessibility & Inclusion

WCAG AA minimum across the surface (4.5:1 body text, 3:1 large text and UI affordances). All motion honors `prefers-reduced-motion`. Full keyboard operability for the chat, lifecycle actions, and inspector forms. Status is never conveyed by color alone (lifecycle stages carry labels and icons).
