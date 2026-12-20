import { chromium } from "playwright-core";
import fs from "node:fs";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: [
    process.env.CHROME_PATH,
    process.env.PROGRAMFILES + "/Google/Chrome/Application/chrome.exe",
    process.env["PROGRAMFILES(X86)"] + "/Microsoft/Edge/Application/msedge.exe",
    process.env.USERPROFILE +
      "/.cache/puppeteer/chrome/win64-152.0.7977.42/chrome-win64/chrome.exe",
  ].find((f) => f && fs.existsSync(f)),
  headless: true,
});
const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
p.setDefaultTimeout(process.env.DEMO_URL ? 30000 : 7000);
p.on("pageerror", (e) => console.error(e));
await p.goto(process.env.DEMO_URL || "http://localhost:4173", {
  waitUntil: "domcontentloaded",
});
await p.waitForSelector(".hero");
await p.evaluate(() => document.fonts.ready);

const click = async (text) =>
  p.getByRole("button", { name: text, exact: true }).first().click();
const has = async (text) =>
  p.getByText(text, { exact: true }).first().waitFor();
const demo = async (text) => {
  await click("Demo");
  await p
    .locator(".dialog")
    .getByRole("button", { name: text, exact: true })
    .click();
};
const reset = async () => {
  await demo("Reset dinner demo");
  await has("11 students joined");
  await p.locator(".dialog").waitFor({ state: "hidden" });
};
const snap = async (name) => {
  await p.waitForTimeout(450);
  await p.screenshot({ path: "test-results/" + name + ".png" });
};
try {
  await reset();
  await snap("home");
  await click("Manage pool");
  const min = p.getByLabel("Minimum orders", { exact: false }),
    cap = p.getByLabel("Kitchen capacity", { exact: false });
  await min.fill("13");
  await cap.fill("18");
  await click("Save limits");
  await has("Published");
  await p.reload({ waitUntil: "domcontentloaded" });
  await click("Manage pool");
  assert.equal(await cap.inputValue(), "18");
  await snap("settings");
  await click("Roll Junction");
  await has("Published");
  assert.equal(await cap.inputValue(), "12");
  await click("Bowl House");
  await has("Published");
  assert.equal(await min.inputValue(), "18");
  await click("Campus Kitchen");
  await has("Published");
  assert.equal(await min.inputValue(), "13");
  await click("Student menu");
  await has("2 more for free delivery");
  await demo("+5 students");
  await has("16 / 18");
  await click("+5 students");
  await has("18 / 18");
  await click("Close");
  await has("Full");
  assert(
    await p.getByRole("button", { name: "Add Paneer Kathi Roll" }).isDisabled(),
  );
  await reset();
  console.log(
    "PASS: restaurant-specific settings persist, block overbooking and survive switches",
  );
  await click("Mess Sync");
  await click("Skip dinner here");
  await p.locator(".pick").waitFor();
  await has("17 meals");
  await click("Menu");
  for (const run of [true, false]) {
    await click("Add Paneer Kathi Roll");
    await click("Standard");
    await has("₹202");
    await click("View Campus Drop");
    await has("₹152");
    if (!run)
      await p
        .locator(".dialog")
        .screenshot({ path: "test-results/bill.png", animations: "disabled" });
    if (run) await click("Hostel runner Block A · +₹15");
    await click(run ? "Join drop · ₹167" : "Join drop · ₹152");
    await has("12 students joined");
    await p.reload({ waitUntil: "domcontentloaded" });
    await click("My drop");
    await has("12 students joined");
    await demo("Close pool at 8:30 PM");
    await has("12 confirmed dinners");
    await snap("kitchen");
    await click("Start batch prep");
    await click("Dispatch crate");
    await click("Arrived at gate");
    await click("Hand over crate");
    if (run) {
      await click("View runner job");
      await click("Accept and pick up");
      await click("View student code");
    } else await click("Collect dinner");
    const code = await p.locator(".digits").innerText();
    if (run) await demo("Runner");
    await p.locator(".code").fill("0000");
    await click("Confirm handoff");
    await has("Incorrect pickup code. Try again.");
    await p.locator(".code").fill(code);
    await click("Confirm handoff");
    await has(run ? "₹15 earned" : "Dinner collected!");
    await snap(run ? "runner" : "gate");
    await demo("Ops");
    await has("₹11");
    await snap("ops");
    await reset();
  }
  await click("Add Paneer Kathi Roll");
  await click("Join drop · ₹152");
  await has("12 students joined");
  await demo("Remove one simulated student");
  await has("11 / 24");
  await click("Close pool at 8:30 PM");
  await has("Drop cancelled");
  await click("Switch to standard · ₹202");
  await has("Standard delivery selected");
  await reset();
  await click("Invite hostel mates");
  const [guest] = await Promise.all([
    p.context().waitForEvent("page"),
    p.getByRole("link", { name: "Open second student view" }).click(),
  ]);
  await guest.getByRole("button", { name: "Join · ₹152" }).click();
  await guest
    .getByText("Reserved for Main Gate pickup", { exact: false })
    .waitFor();
  await has("12 students joined");
  await click("Close");
  await click("Add Paneer Kathi Roll");
  await click("Join drop · ₹152");
  await has("13 students joined");
  await demo("Close pool at 8:30 PM");
  await has("13 confirmed dinners");
  await click("Start batch prep");
  await click("Dispatch crate");
  await click("Arrived at gate");
  await click("Hand over crate");
  const receipt = guest.locator(".success");
  await guest.getByPlaceholder("Enter pickup code").waitFor();
  await guest
    .getByPlaceholder("Enter pickup code")
    .fill((await receipt.innerText()).match(/code (\d+)/)[1]);
  await guest.getByText("Confirm guest pickup").click();
  await guest.getByText("Dinner collected", { exact: false }).waitFor();
  await guest.close();
  await click("Collect dinner");
  await p.locator(".code").fill(await p.locator(".digits").innerText());
  await click("Confirm handoff");
  await has("Dinner collected!");
  await reset();
  console.log("PASS: two independent browser orders and pickup codes");
  await p.setViewportSize({ width: 390, height: 844 });
  await snap("mobile");
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  console.log(
    "PASS: forecast, persistence, runner, desk, invalid codes, cancellation, mobile",
  );
} finally {
  await browser.close();
}
