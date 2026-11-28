import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { chromium } from "playwright-core";

const base = process.env.TEACHER_DRAFT_TEST_URL || "http://127.0.0.1:3759";
if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL to the isolated test database.");
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});

try {
  const context = await browser.newContext({ viewport: { width: 375, height: 850 } });
  const detail = base + "/teacher/curriculum/352";
  const catalog = base + "/teacher/curriculum";
  const email = randomUUID() + "@example.test";
  const role = action => execFileSync("npm", ["run", "teacher:access", "--", action, email], { stdio: "pipe" });
  const page = await context.newPage();
  await page.goto(detail);
  await page.waitForURL(catalog);
  assert.equal(await page.locator("#word-draft").count(), 0);
  const signup = await page.request.post(base + "/api/auth/sign-up/email", {
    headers: { Origin: base },
    data: { email, password: randomUUID(), name: "Draft editor" },
  });
  assert.equal(signup.status(), 200);
  await page.goto(detail);
  await page.getByText("Teacher access is required.", { exact: true }).waitFor();
  role("grant");

  const stale = await context.newPage();
  await Promise.all([page.goto(detail), stale.goto(detail)]);
  const draft = tab => tab.locator("#word-draft");
  async function save(tab, gloss, example, result) {
    await draft(tab).locator("textarea[name=gloss]").fill(gloss);
    await draft(tab).locator("textarea[name=example]").fill(example);
    await draft(tab).getByRole("button", { name: "Save draft", exact: true }).click();
    await tab.waitForURL(`**/352?draft=${result}#word-draft`);
  }
  await save(page, "在疑问句中给出选择。", "你想喝茶还是喝水？", "saved");
  await page.getByText("Draft saved.", { exact: true }).waitFor();
  await save(stale, "较旧的草稿内容。", "你喝茶还是喝水？", "conflict");
  await draft(stale).getByRole("alert").waitFor();
  assert.equal(await draft(stale).locator("textarea[name=gloss]").inputValue(), "在疑问句中给出选择。");

  await page.goto(detail);
  await save(page, "在选择问句中连接两个或多个选项。", "你想吃鱼还是面条儿？", "saved");
  await draft(page).getByText("Latest 30 draft versions", { exact: true }).click();
  assert.equal(await draft(page).locator("ol li").count(), 2);
  await draft(page).getByText("你想喝茶还是喝水？", { exact: true }).waitFor();
  await draft(page).locator("ol").getByText("你想吃鱼还是面条儿？", { exact: true }).waitFor();
  await page.getByRole("heading", { name: "还是", exact: true }).waitFor();
  await page.getByText(/Print \/ PDF page · 85 \/ 88/).waitFor();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

  role("revoke");
  await draft(page).getByRole("button", { name: "Save draft", exact: true }).click();
  await page.waitForURL(catalog);
  assert.equal(await page.locator("#word-draft").count(), 0);
  console.log("Passed: teacher-only drafts, two versions, stale edit rejection, preserved official sources, and revoked access on save.");
} finally {
  await browser.close();
}
