/* End-to-end walkthrough of the core loop, with screenshots at each step. */
import { chromium } from "playwright";

const BASE = "http://localhost:4044/";
const shot = (page, name) =>
  page.screenshot({ path: `/tmp/cs-${name}.png`, animations: "allow" });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on("console", (m) => {
  if (m.type() === "error") console.log("CONSOLE ERROR:", m.text());
});
page.on("pageerror", (e) => console.log("PAGE ERROR:", e.message));

await page.goto(BASE);
await page.waitForTimeout(1200);

// 0. First-run welcome cover -> returning-user path
await shot(page, "00-welcome");
await page.getByRole("button", { name: /Continue as Acme Games/ }).click();
await page.waitForTimeout(600);

// 1. New product onboarding
await page.getByRole("button", { name: "New product" }).click();
await page.waitForTimeout(400);
await shot(page, "01-onboarding");

// 2. Run the conversational setup from a sample prompt
await page.getByRole("button", { name: /Starhaven is a space-trading/ }).click();
await page.waitForTimeout(2600); // thinking + plan
await shot(page, "02-assistant-plan");
await page.waitForTimeout(9000); // receipts play out
await shot(page, "03-receipts-summary");

// 3. Expand a receipt payload
const receipt = page.locator("code", { hasText: "save_jurisdiction" }).first();
await receipt.click();
await page.waitForTimeout(400);
await shot(page, "04-receipt-expanded");

// 4. Push to Test from the summary suggestion
await page.getByRole("button", { name: "Push to Test", exact: true }).first().click();
await page.waitForTimeout(1100);
await shot(page, "05-promoting");
await page.waitForTimeout(1700); // confirm + propagation start
await shot(page, "06-propagating");
await page.waitForTimeout(3200);
await shot(page, "07-test-reflected");

// 4b. The other two end-user screens in the preview
await page.getByRole("tab", { name: "Parent", exact: true }).click();
await page.waitForTimeout(500);
await shot(page, "07b-parent-view");
await page.getByRole("button", { name: /Approve \d/ }).click();
await page.waitForTimeout(900);
await shot(page, "07c-parent-approved");
await page.getByRole("tab", { name: "Verify" }).click();
await page.waitForTimeout(500);
await shot(page, "07d-verify-methods");
await page.getByRole("tab", { name: "Age gate" }).click();
await page.waitForTimeout(400);

// 4c. Device switcher: tablet and desktop frames
await page.getByRole("button", { name: "Tablet", exact: true }).click();
await page.waitForTimeout(600);
await shot(page, "07e-tablet");
await page.getByRole("button", { name: "Desktop", exact: true }).click();
await page.waitForTimeout(600);
await shot(page, "07f-desktop");
await page.getByRole("button", { name: "Mobile", exact: true }).click();
await page.waitForTimeout(500);

// 5. Inspector: edit, then conflict
await page.getByRole("tab", { name: "Configure" }).click();
await page.waitForTimeout(500);
await shot(page, "08-inspector");
const ageSelect = page.locator("#perm-age-chat");
await ageSelect.selectOption("16");
await page.waitForTimeout(500);
await shot(page, "09-dirty-bar");
await page.getByRole("button", { name: /Simulate dashboard edit/ }).click();
await page.waitForTimeout(300);
await page.getByRole("button", { name: "Save changes" }).click();
await page.waitForTimeout(700);
await shot(page, "10-conflict");
await page.getByRole("button", { name: /Reload r/ }).click();
await page.waitForTimeout(500);

// 6. Make a clean edit and save
await page.locator("#perm-age-chat").selectOption("16");
await page.waitForTimeout(300);
await page.getByRole("button", { name: "Save changes" }).click();
await page.waitForTimeout(1400);
await shot(page, "11-saved");

// 7. Push to test again, then Submit for Review -> hits the subscription gate
await page.getByRole("button", { name: "Push to Test", exact: true }).first().click();
await page.waitForTimeout(6500);
await page.getByRole("button", { name: "Submit for Review" }).click();
await page.waitForTimeout(600);
await shot(page, "12-upgrade-modal");
await page.getByRole("button", { name: "Acquire subscription" }).last().click();
await page.waitForTimeout(3200); // processing + done + close
await shot(page, "13-after-upgrade");
await page.getByRole("button", { name: "Submit for Review" }).click();
await page.waitForTimeout(2400);
await shot(page, "14-in-review");

// 7b. LPR approves, then the dashboard publish is simulated -> Live
await page.getByRole("button", { name: /Simulate approval/ }).click();
await page.waitForTimeout(500);
await page.getByRole("button", { name: /Simulate publish/ }).click();
await page.waitForTimeout(800);
await shot(page, "14b-live");

// 8. Plan view
await page.getByRole("button", { name: /Sandbox plan|Concierge plan/ }).click();
await page.waitForTimeout(500);
await shot(page, "15-plan");

// 8b. All-products page, then open a product from a card
await page.getByRole("button", { name: "Products", exact: true }).click();
await page.waitForTimeout(700);
await shot(page, "15b-products");
await page.getByRole("button", { name: /Skyforge/ }).first().click();
await page.waitForTimeout(500);

// 9. Assistant change request on a configured product (Aniimo)
await page.getByRole("button", { name: /Aniimo/ }).click();
await page.waitForTimeout(400);
await page.getByLabel("Message the Studio Assistant").fill("Add Germany as a launch market");
await page.keyboard.press("Enter");
await page.waitForTimeout(4200);
await shot(page, "16-change-request");

// 9b. Session history: expand the seeded "Initial setup" thread
await page.getByRole("button", { name: /Initial setup/ }).click();
await page.waitForTimeout(500);
await shot(page, "16b-history-expanded");
await page.getByRole("button", { name: /Initial setup/ }).click();
await page.waitForTimeout(300);

// 9c. Archive the current thread by starting a new session
await page.getByRole("button", { name: "New session" }).click();
await page.waitForTimeout(500);
await shot(page, "16c-new-session");

// 10. Narrow viewport: preview overlay
await page.setViewportSize({ width: 1100, height: 800 });
await page.waitForTimeout(300);
await page.getByRole("button", { name: "Show preview" }).click();
await page.waitForTimeout(600);
await shot(page, "17-narrow-overlay");
await page.keyboard.press("Escape");
await page.waitForTimeout(400);

// 10c. Exploration v2 — workbench: chat dock + build/configure/preview
await page.setViewportSize({ width: 1560, height: 940 });
await page.waitForTimeout(300);
await page.getByRole("button", { name: "v2 · Workbench" }).click();
await page.waitForTimeout(800);
await shot(page, "19-v2-build");
await page.getByRole("tab", { name: "Configure" }).click();
await page.waitForTimeout(500);
await shot(page, "19b-v2-configure");
await page.getByRole("tab", { name: "Preview" }).click();
await page.waitForTimeout(500);
await page.getByRole("button", { name: "Tablet", exact: true }).click();
await page.waitForTimeout(700);
await shot(page, "19c-v2-preview-tablet");

// 10c2. Exploration v2.5 — chat-as-build, configure read-only -> Edit
await page.getByRole("button", { name: "v25 · Workbench 2.5" }).click();
await page.waitForTimeout(700);
await shot(page, "19d-v25-build");
await page.getByRole("tab", { name: "Configure" }).click();
await page.waitForTimeout(500);
await shot(page, "19e-v25-readonly");
await page.getByRole("button", { name: "Edit" }).click();
await page.waitForTimeout(500);
await shot(page, "19f-v25-edit");
await page.getByRole("button", { name: "Done" }).click();
await page.waitForTimeout(300);

// 10d. Exploration v3 — the agent with the app inside it
await page.getByRole("button", { name: "v3 · Agent" }).click();
await page.waitForTimeout(800);
await shot(page, "20-v3-agent");
await page.getByLabel("Ask your agent").fill("Add France as a launch market");
await page.keyboard.press("Enter");
await page.waitForTimeout(4200);
await shot(page, "20b-v3-agent-write");

// 10e. Exploration v4 — manifest: edit, plan, apply
await page.getByRole("button", { name: "v4 · Manifest" }).click();
await page.waitForTimeout(700);
const manifest = page.getByLabel("Compliance manifest");
const json = (await manifest.inputValue()).replace('"consent_age": 13', '"consent_age": 14');
await manifest.fill(json);
await page.getByRole("button", { name: "Plan", exact: true }).click();
await page.waitForTimeout(500);
await shot(page, "21-v4-plan");
await page.getByRole("button", { name: /Apply \d+ change/ }).click();
await page.waitForTimeout(1500);
await shot(page, "21b-v4-applied");

// Back to v1 for the reset test
await page.getByRole("button", { name: "v1 · Studio" }).click();
await page.waitForTimeout(500);

// 10b. Reset demo: two-step confirm, reload, welcome cover returns
await page.getByRole("button", { name: "Reset demo" }).click();
await page.waitForTimeout(300);
await page.getByRole("button", { name: /Press again to reset/ }).click();
await page.waitForTimeout(1500);
await shot(page, "18-after-reset");

// 11. Fresh-user path: empty workspace, brief -> Test -> Review -> Live
const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const p2 = await ctx2.newPage();
p2.on("console", (m) => {
  if (m.type() === "error") console.log("CONSOLE ERROR (fresh):", m.text());
});
p2.on("pageerror", (e) => console.log("PAGE ERROR (fresh):", e.message));
await p2.goto(BASE);
await p2.waitForTimeout(1000);
await p2.getByRole("button", { name: "Start your first product" }).click();
await p2.waitForTimeout(700);
await shot(p2, "20-fresh-empty");
await p2.getByRole("button", { name: /Doodlebug is a drawing app/ }).click();
await p2.waitForTimeout(9500); // plan + receipts play out
await shot(p2, "21-fresh-configured");
await p2.getByRole("button", { name: "Push to Test", exact: true }).first().click();
await p2.waitForTimeout(6500);
await p2.getByRole("button", { name: "Submit for Review" }).click();
await p2.waitForTimeout(2600); // no gate: 0 of 2 slots used
await shot(p2, "22-fresh-in-review");
await p2.getByRole("button", { name: /Simulate approval/ }).click();
await p2.waitForTimeout(400);
await p2.getByRole("button", { name: /Simulate publish/ }).click();
await p2.waitForTimeout(700);
await shot(p2, "23-fresh-live");
await ctx2.close();

await browser.close();
console.log("done");
