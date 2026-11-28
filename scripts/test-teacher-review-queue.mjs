import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { chromium } from "playwright-core";
import pg from "pg";

const base = process.env.TEACHER_QUEUE_TEST_URL || "http://127.0.0.1:3761";
if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL to the isolated test database.");
const database = new pg.Client({ connectionString: process.env.DATABASE_URL });
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const detail = base + "/teacher/curriculum/352";
const catalog = base + "/teacher/curriculum";
const queue = catalog + "/review-queue";
const empty = "There are no drafts for you to review.";
const role = (action, email) => execFileSync("npm", ["run", "teacher:access", "--", action, email], { stdio: "pipe" });
const button = (page, name) => page.getByRole("button", { name, exact: true });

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
  await database.connect();
  const guest = await browser.newPage();
  await guest.goto(queue);
  await guest.waitForURL(catalog);
  await guest.getByRole("link", { name: "Sign in as a teacher" }).waitFor();
  const { page: author, email: authorEmail } = await teacher("Queue author");
  const { page: reviewer, email: reviewerEmail } = await teacher("Queue reviewer");

  async function saveDraft(gloss) {
    await author.goto(detail);
    await author.locator("textarea[name=gloss]").fill(gloss);
    await author.locator("textarea[name=example]").fill("你想喝茶还是喝水？");
    await button(author, "Save draft").click();
    await author.waitForURL("**/352?draft=saved#word-draft");
  }
  await saveDraft("已送审的教学释义。");
  await button(author, "Submit this version for review").click();
  await author.waitForURL("**/352?workflow=sent#word-draft");
  await saveDraft("新版草稿的教学释义。");

  await author.goto(queue);
  await author.getByText(empty, { exact: true }).waitFor();
  await reviewer.goto(base + "/teacher");
  await reviewer.getByRole("link", { name: "Review queue", exact: true }).click();
  await reviewer.getByRole("link", { name: /还是.*Version/ }).click();
  await reviewer.waitForURL("**/352/versions/*");
  const versionUrl = reviewer.url();
  await reviewer.getByText("已送审的教学释义。", { exact: true }).waitFor();
  assert.equal(await reviewer.getByText("新版草稿的教学释义。", { exact: true }).count(), 0);
  await guest.goto(versionUrl);
  await guest.waitForURL(catalog);
  assert.equal(await guest.getByText("已送审的教学释义。", { exact: true }).count(), 0);

  await button(reviewer, "Save review decision").click();
  await reviewer.waitForURL(versionUrl + "?workflow=decided");
  await reviewer.getByText("Version review status · Approved", { exact: true }).waitFor();
  await reviewer.getByRole("link", { name: "Review queue", exact: true }).click();
  await reviewer.getByText(empty, { exact: true }).waitFor();

  await database.query(`WITH inserted AS (
    INSERT INTO hsk_word_drafts (submission_id, word_serial, previous_sequence, teacher_id, gloss, example)
    SELECT gen_random_uuid(), n, 0, u.id, '分页测试', '分页测试' FROM generate_series(1, 27) n
    CROSS JOIN "user" u WHERE u.email = $1 RETURNING sequence, teacher_id
  )
  INSERT INTO hsk_draft_reviews (draft_sequence, submitted_by)
  SELECT sequence, teacher_id FROM inserted`, [authorEmail]);
  await reviewer.reload();
  assert.equal(await reviewer.locator(".learning-list li").count(), 25);
  await reviewer.getByRole("link", { name: "Next page", exact: true }).click();
  await reviewer.waitForURL("**/review-queue?after=*");
  assert.equal(await reviewer.locator(".learning-list li").count(), 2);
  await reviewer.getByRole("link", { name: "Back to first page", exact: true }).click();
  await reviewer.waitForURL(queue);
  assert.equal(await reviewer.locator(".learning-list li").count(), 25);
  assert.ok(await reviewer.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  role("revoke", reviewerEmail);
  await reviewer.reload();
  await reviewer.waitForURL(catalog);
  role("revoke", authorEmail);
  console.log("Passed: queue access, author exclusion, exact submitted version, review removal, 25/2 pagination, mobile layout and role revocation.");
} finally {
  await browser.close();
  await database.end();
}
