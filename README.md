# Compliance Studio

A working end-to-end prototype of the Compliance Studio product experience, built from the
six product specs in [`specs/`](specs/). It implements the v1 loop the spec decomposition
recommends, and nothing the reviews deferred.

## Run it

```bash
npm install
npm run dev        # http://localhost:4044
```

`node scripts/verify.mjs` replays the full walkthrough headlessly (requires
`npx playwright install chromium` once) and drops screenshots in `/tmp/cs-*.png`.

## What's implemented (mapped to the specs)

| Spec | In this build |
| --- | --- |
| `conversational-compliance-setup` | Describe a product in the Build chat; the Studio Assistant writes the baseline, permissions, and per-market overrides as auditable MCP receipts (`save_product`, `set_compliance_baseline`, `save_permissions`, `save_jurisdiction`), each pending until confirmed. Output is framed as a reviewed draft, not legal advice. Configured products take targeted change requests ("add Germany", "set chat to 16"). |
| `live-preview-real-surfaces` | A phone-framed age gate rendered from the Test environment's snapshot (never the unsaved draft), with flow-aware params (jurisdiction, test age). After a push it shows a propagation state and re-fetches until the widget reflects the new version. A stale banner appears whenever the draft is ahead of Test. |
| `promote-lifecycle` | Draft → Test → Review → Live rail with per-stage version stamps. Push to Test saves the draft first (the stale-push fix), then promotes, and advances local state only on confirmation. Live is honest: dashboard-only, never claimable from the portal. |
| `editable-system-of-record` | The Configure tab writes back through the same contract, with `if_revision` optimistic concurrency. A simulated dashboard edit demonstrates the conflict path: the save is rejected, never clobbered, and the inspector surfaces "reload" instead. |
| `self-serve-pricing-entitlements` | Free Sandbox (build + Test), one paid action: going Live consumes a product subscription. Submitting for Review without a slot opens the single upgrade moment (mock checkout, clearly labeled; pricing marked placeholder). Enterprise stays sales-led. |
| `generated-compliance-docs` | Deliberately absent, per the KILL-for-v1 verdict. |

Seeded demo products: Aniimo (in Test), Skyforge (draft), Pixie (in review), Cartly (live).
neimo's regulatory data is simulated in `src/data/jurisdictions.ts`; all writes are local.

## Stack

Vite + React 19 + TypeScript, Tailwind v4 (brand tokens in `src/styles/app.css`: navy 950-600
canvas scale, purple `#7C5CFC` primary, cyan accent), zustand, Inter / JetBrains Mono, Phosphor
icons, transitions.dev motion snippets. Design context lives in `PRODUCT.md` and `DESIGN.md`.

The welcome screen offers two demo paths: **Start your first product** (empty workspace, clean
plan) or **Continue as Acme Games** (a seeded team mid-flight). The choice persists per browser
tab.

## Deploy

The app is a fully static Vite SPA with no server, no env vars, and no external services —
everything is simulated client-side.

```bash
git init -b main                     # already done if you cloned
git add -A && git commit -m "..."
git remote add origin <your-repo-url>
git push -u origin main
```

On [Vercel](https://vercel.com/new): import the repo and accept the defaults — the Vite preset
is auto-detected (build `npm run build`, output `dist/`). No configuration file is needed.
