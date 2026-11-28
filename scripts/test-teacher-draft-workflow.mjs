import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { chromium } from "playwright-core";

const base = process.env.TEACHER_WORKFLOW_TEST_URL || "http://127.0.0.1:3760";
if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL to the isolated test database.");
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const detail = base + "/teacher/curriculum/352";
const catalog = base + "/teacher/curriculum";
const role = (action, email) => execFileSync("npm", ["run", "teacher:access", "--", action, email], { stdio: "pipe" });
const button = (page, name) => page.getByRole("button", { name, exact: true });
const sendReview = page => button(page, "Submit this version for review");
const decisionForm = page => page.locator("#word-draft select[name=decision]");
const saveDecision = page => button(page, "Save review decision");

async function teacher(name) {
  const page = await browser.newPage({ viewport: { width: 375, height: 850 } });
  const email = randomUUID() + "@example.test";
  const signup = await page.request.post(base + "/api/auth/sign-up/email", {
    headers: { Origin: base }, data: { email, password: randomUUID(), name },
  });
  assert.equal(signup.status(), 200);
  role("grant", email);
  return { page, email };
}

try {
  const { page: author, email: authorEmail } = await teacher("Draft author");
  const { page: reviewer, email: reviewerEmail } = await teacher("Peer reviewer");
  async function createDraft(gloss, example) {
    await author.goto(detail);
    await author.locator("textarea[name=gloss]").fill(gloss);
    await author.locator("textarea[name=example]").fill(example);
    await button(author, "Save draft").click();
    await author.waitForURL("**/352?draft=saved#word-draft");
  }

  await createDraft("在两个选项之间提问。", "你想喝茶还是喝水？");
  await reviewer.goto(detail);
  assert.equal(await sendReview(reviewer).count(), 0);
  await sendReview(author).click();
  await author.waitForURL("**/352?workflow=sent#word-draft");
  await author.getByText("Version review status · Awaiting peer review", { exact: true }).waitFor();
  assert.equal(await saveDecision(author).count(), 0);

  await reviewer.goto(detail);
  await decisionForm(reviewer).selectOption("approved");
  await saveDecision(reviewer).click();
  await reviewer.waitForURL("**/352?workflow=decided#word-draft");
  await reviewer.getByText("Version review status · Approved", { exact: true }).waitFor();

  await createDraft("在选择问句中连接选项。", "你想吃鱼还是面条儿？");
  await author.getByText("Version review status · Not submitted", { exact: true }).waitFor();
  await author.getByText("Latest 30 draft versions", { exact: true }).click();
  await author.getByText("Version review status · Approved", { exact: true }).waitFor();
  await sendReview(author).click();
  await author.waitForURL("**/352?workflow=sent#word-draft");

  await reviewer.goto(detail);
  await decisionForm(reviewer).selectOption("returned");
  await saveDecision(reviewer).click();
  await reviewer.waitForURL("**/352?workflow=invalid#word-draft");
  await reviewer.getByText("Version review status · Awaiting peer review", { exact: true }).waitFor();
  await decisionForm(reviewer).selectOption("returned");
  await reviewer.locator("#word-draft textarea[name=note]").fill("请标注这句话属于选择疑问句。");
  role("revoke", reviewerEmail);
  await saveDecision(reviewer).click();
  await reviewer.waitForURL(catalog);
  role("grant", reviewerEmail);
  await reviewer.goto(detail);
  await decisionForm(reviewer).selectOption("returned");
  await reviewer.locator("#word-draft textarea[name=note]").fill("请标注这句话属于选择疑问句。");
  await saveDecision(reviewer).click();
  await reviewer.waitForURL("**/352?workflow=decided#word-draft");
  await reviewer.getByText("Version review status · Returned", { exact: true }).waitFor();
  await reviewer.getByText("请标注这句话属于选择疑问句。", { exact: true }).waitFor();
  assert.equal(await saveDecision(reviewer).count(), 0);
  role("revoke", authorEmail);
  role("revoke", reviewerEmail);
  console.log("Passed: author-only submission, peer approval, version isolation, required return note, revoked access, and final return state.");
} finally {
  await browser.close();
}
