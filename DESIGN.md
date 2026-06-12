# Design

## Visual Theme

Deep-space instrument panel. The Compliance Studio brand: a near-black navy canvas (`#06050F`) with electric purple (`#7C5CFC`) as the single voice of action, cyan as the secondary signal, and a faint purple bloom at the top of the canvas as ambient brand light. Precision and trust still rule — nothing bounces, state changes are crisp and confirmed — but the mood is nocturnal and electric rather than clinical.

Theme is locked to dark, matching the Compliance Studio brand system (navy 950–500 scale, purple 400–700 scale, Inter + JetBrains Mono).

## Color

Brand hex values ported from the Compliance Studio design system. Strategy: Restrained (neutral navy surfaces, saturated color under 10% of any screen). Elevation rises lighter: 950 canvas → 900 panels → 800 wells.

```css
:root {
  --bg: #06050F;             /* navy-950, app canvas */
  --surface: #0D0B21;        /* navy-900, panels, rails, chat bubbles */
  --surface-2: #1A1735;      /* navy-800, inset wells, code/receipt chrome */
  --ink: #FFFFFF;            /* body text */
  --muted: #A6A2C0;          /* secondary text, lavender-gray */
  --line: #231F45;           /* navy-700, hairlines */
  --line-strong: #2D2755;    /* navy-600, scrollbars, strong borders */
  --primary: #7C5CFC;        /* brand purple: actions, selection, Test */
  --primary-strong: #9B7FFF; /* purple-400: hover goes lighter on dark */
  --primary-ink: #FFFFFF;    /* text on primary fills */
  --accent: #22D3EE;         /* cyan: Review states, plan badge */
  --accent-deep: #67E8F9;    /* readable cyan text on dark soft fills */
  --success: #34D399;        /* confirmed states, Live (dashboard truth) */
  --danger: #E5484D;         /* conflicts, errors */
}
```

Rules: white text on all saturated fills (primary, danger). Soft fills are the brand color mixed ~15% into navy-900, with the light variant of that color as text. Accent never decorates; it marks Review-stage and plan/entitlement moments only. Lifecycle stages: Draft = neutral ink, Test = primary, Review = accent, Live = success and always labeled with its dashboard-only constraint. Shadows are black-based, never ink-based. Modals and floating bars elevate to `surface`; scrims are `black/60`.

## Typography

Two families, two voices — the brand pairing.

- **UI / body:** Inter (variable). Fixed rem scale, ratio ~1.2: 12 / 13 / 14 (base) / 16 / 20 / 24 / 30. Weight does the hierarchy work (450 body, 550 labels, 650 headings).
- **Mono:** JetBrains Mono for everything that is compliance truth: MCP receipt payloads, revision ids, version stamps, jurisdiction codes, key names, ages.
- No display font. No fluid clamp scales. `tracking` normal; headings `-0.01em`.

## Layout

Five product-experience explorations share one store, so state carries across versions: **v1 Studio** (the shell below), **v2 Workbench** (one enclosure split in two: a slim chat dock on the left and a wide canvas that flips between Build — a playground of direct-manipulation cards for baseline, the full permission catalog by category, market toggles, data notices, access & engine — Configure, the readable system of record, and Preview, the end-user surfaces at real device sizes: 330px mobile, 560px tablet, 880px desktop with browser chrome), and **v3 Agent** (the pattern inverted per agent-native apps: your own agent is the outer surface, holding workspace context — product-brief.md, brand-guidelines.md, markets.csv — and connections, with Compliance Studio running inside it as a browser window at compliance.k-id.com/studio; receipts render as `compliance-studio.*` MCP tool calls, and the embedded window pulses when a write confirms), **v2.5 Workbench recombined** (Build is the full-width conversation; Configure is one record — read-only until Edit unlocks every attribute in place, saved through the same if_revision bar), and **v4 Manifest** (developer-native, no prompts: the setup as a declarative `compliance.manifest.json` with a terraform-style edit → plan → apply loop; the plan is a computed diff, apply is one conflict-safe write, and the rail carries lifecycle, SDK keys, a CI hint, and the receipt audit trail). Conversation history is shared vocabulary across v1, v2, v2.5, and v3 via the session-history block: earlier sessions collapse into titled, dated accordions above a "Current session" divider, each expanding read-only in that surface's own message style. The switcher lives above the reset control in the v1 sidebar; the other versions carry a floating version pill, bottom right.

The configuration surface mirrors the real Compliance Studio: a categorized permission catalog (Social, Communication, Commerce, Advertising) with essential-feature flags, age-assurance methods (face scan with confidence floor, ID scan), age-appeal methods (card check, ID scan, trusted-adult consent, SSN check for the US), parent-assistance options (email, QR, OTP), data notices (declared collected data elements), product access (civil/digital-consent/custom minimum age, Data Lite mode), engine baselines (best practice vs regulator-issued guidance), and multi-product approval. The assistant asks for launch markets when a brief omits them, since markets decide consent ages and per-market rules.

App shell: top bar (product switcher, lifecycle rail, plan badge) + slim left nav (Build / Configure / Plan) + center work pane + persistent right preview pane (device frame). Preview collapses under 1100px behind a toggle; nav collapses to icons under 1280px. A one-screen welcome cover (texts-reveal entrance) fronts the first session per tab with two paths: "Start your first product" boots an empty workspace with a clean plan, "Continue as Acme Games" enters the seeded team mid-flight. The choice persists per tab via sessionStorage.

Spacing on a 4px grid; pane padding 20-24px; section rhythm inside panes 32px. Hairline dividers over cards wherever possible; cards only for receipts (they are artifacts) and the device frame (it is an object).

Radius system: 8px for controls and inputs, 12px for panels/cards, full-pill for stage chips and badges. Documented rule, applied everywhere.

## Components

- **Receipt card:** mono header (tool name, e.g. `set_compliance_baseline`), status tick on confirm, expandable payload, revision id. The atomic unit of trust.
- **Lifecycle rail:** four stages with per-stage version stamps. Confirmed-only advancement; in-flight stage shows progress (save → promote → confirm), never optimism.
- **Device preview:** device frame rendering the configured test-environment surfaces; a compact segmented control switches between the three end-user screens (age gate, guardian approval, age verification methods) and an icon group switches the device (mobile, tablet, desktop; the bezel tweens size over 300ms ease-in-out). Desktop renders the widget as a centered card behind browser chrome, the way the hosted web flow ships. Flow-aware params (jurisdiction, test age); skeleton + "propagating" poll state after a push; screen switches cross-blur (240ms).
- **Inspector sections:** baseline, permissions, jurisdictions; label-above inputs, dirty-state bar with Save, conflict state surfaces "someone changed this, reload" inline.
- **Assistant chat:** plain message stream, shimmer "thinking" state, receipts inline in the stream; "reviewed draft, not legal advice" framing pinned to summaries. Conversations are organized into sessions: earlier sessions collapse into titled, dated accordion cards above a "Current session" divider (each expands inline, read-only, with its receipts), a quiet "New session" action archives the live thread, and seeded products ship with believable history whose receipts match their config.
- **Reset demo:** a quiet two-step button above the plan card (arm → confirm within 3.5s) that clears the per-tab choice and reloads to the welcome cover.
- Every interactive component ships default / hover / focus / active / disabled / loading / error states. Skeletons over spinners; empty states teach the loop.

## Motion

Fast, confirmed, never decorative. 120-250ms, custom ease-out `cubic-bezier(0.23, 1, 0.32, 1)`; ease-in-out for on-screen morphs. Press feedback `scale(0.97)`. Transitions over keyframes for anything interruptible. Vocabulary (transitions.dev): text-states-swap for lifecycle status lines, success-check on confirmed promotes and guardian approval, skeleton-reveal for the preview, tabs-sliding for segmented controls (with roving arrow-key navigation), shimmer-text for assistant thinking, error-state-shake for conflicts, modal scale for the single upgrade moment, tooltip (hover and focus-visible, 80ms in-delay, instant out) for lifecycle chips and icon buttons, texts-reveal for the welcome cover and the build empty state, panel-reveal (x-axis) for the narrow-viewport preview overlay. List entrances stagger at 50ms steps via `.stagger-children`. Everything is reachable and animated without a pointer: state-driven motion (receipts, version digits, status swaps) plus focus-visible parity on all hover affordances. All gated behind `prefers-reduced-motion`.
