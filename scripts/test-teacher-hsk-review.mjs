import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { chromium } from "playwright-core";

const base = process.env.TEACHER_REVIEW_TEST_URL || "http://127.0.0.1:3757";
if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL to the isolated test database.");
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});

try {
  const page = await browser.newPage({ viewport: { width: 375, height: 850 } });
  const detail = base + "/teacher/curriculum/352";
  const list = base + "/teacher/curriculum";
  const email = randomUUID() + "@example.test";
  const role = action => execFileSync("npm", ["run", "teacher:access", "--", action, email], { stdio: "pipe" });

  await page.goto(detail);
  await page.waitForURL(list);
  assert.equal(await page.locator("table").count(), 0);
  const signup = await page.request.post(base + "/api/auth/sign-up/email", {
    headers: { Origin: base },
    data: { email, password: randomUUID(), name: "Curriculum reviewer" },
  });
  assert.equal(signup.status(), 200);
  await page.goto(detail);
  await page.getByText("Teacher access is required.", { exact: true }).waitFor();
  role("grant");
  await page.goto(detail);
  await page.getByRole("heading", { name: "还是", exact: true }).waitFor();

  const send = async () => {
    await Promise.all([
      page.waitForResponse(response => response.request().method() === "POST" && response.url().startsWith(detail)),
      submit.click(),
    ]);
  };
  const submit = page.getByRole("button", { name: "Save review", exact: true });
  const decision = page.locator("select[name=decision]");
  const note = page.locator("textarea[name=note]");
  await decision.selectOption("needs_check");
  await send();
  await page.waitForURL("**/352?result=invalid");
  await page.getByText("Check your selection and note.", { exact: false }).waitFor();
  assert.equal(await page.locator("ol li").count(), 0);

  await decision.selectOption("verified");
  await note.fill("Checked official serial and printed page.");
  const verifiedSubmission = await page.locator("input[name=submission]").inputValue();
  await send();
  await page.waitForURL("**/352?result=saved");
  await page.getByText("Review saved.", { exact: true }).waitFor();
  await page.getByText("Manual review status · Checked", { exact: true }).waitFor();

  await page.locator("input[name=submission]").evaluate((input, id) => { input.value = id; }, verifiedSubmission);
  await decision.selectOption("verified");
  await note.fill("Checked official serial and printed page.");
  await send();
  await page.waitForURL("**/352?result=saved");
  assert.equal(await page.locator("ol li").count(), 1);
  await page.reload();

  await decision.selectOption("needs_check");
  await note.fill("Confirm the context for the alternate part of speech.");
  await send();
  await page.getByText("Manual review status · Needs follow-up", { exact: true }).waitFor();
  assert.equal(await page.locator("ol li").count(), 2);
  await page.goto(list + "?q=352");
  await page.getByRole("cell", { name: "Needs follow-up", exact: true }).waitFor();

  await page.goto(detail);
  await decision.selectOption("verified");
  role("revoke");
  await send();
  await page.waitForURL(list);
  await page.getByText("Teacher access is required.", { exact: true }).waitFor();
  role("grant");
  await page.goto(detail);
  assert.equal(await page.locator("ol li").count(), 2);
  await page.getByText("Manual review status · Needs follow-up", { exact: true }).waitFor();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  role("revoke");
  console.log("Passed: anonymous and student access, note validation, two review decisions, duplicate submission, audit history, list status and revocation on save.");
} finally {
  await browser.close();
}
