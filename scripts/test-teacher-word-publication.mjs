import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { chromium } from "playwright-core";
import pg from "pg";

const base = process.env.TEACHER_PUBLICATION_TEST_URL || "http://127.0.0.1:3762";
if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL to the isolated test database.");
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const role = (action, email) => execFileSync("npm", ["run", "teacher:access", "--", action, email], { stdio: "pipe" });
const word = base + "/curriculum/words/352";
const panel = page => page.locator("#publication");
const publish = page => panel(page).getByRole("button", { name: "Publish this version", exact: true });
const withdraw = page => panel(page).getByRole("button", { name: "Withdraw this version", exact: true });

async function teacher(name) {
  const context = await browser.newContext({ viewport: { width: 375, height: 850 } });
  const page = await context.newPage();
  const email = randomUUID() + "@example.test";
  const signup = await page.request.post(base + "/api/auth/sign-up/email", {
    headers: { Origin: base }, data: { email, password: randomUUID(), name },
  });
  assert.equal(signup.status(), 200);
  role("grant", email);
  return { page, email };
}

try {
  await db.connect();
  const author = await teacher("Private draft author");
  const publisher = await teacher("Private publisher");
  const guest = await browser.newPage();
  const versionUrl = sequence => base + "/teacher/curriculum/352/versions/" + sequence;

  const { rows: [authorRow] } = await db.query('SELECT id FROM "user" WHERE email = $1', [author.email]);
  const { rows: [publisherRow] } = await db.query('SELECT id FROM "user" WHERE email = $1', [publisher.email]);
  let previous = "0";
  async function prepare(gloss, decision) {
    const { rows: [draft] } = await db.query(`INSERT INTO hsk_word_drafts
      (submission_id, word_serial, previous_sequence, teacher_id, gloss, example)
      VALUES ($1, 352, $2, $3, $4, '你想喝茶还是喝水？') RETURNING sequence`,
    [randomUUID(), previous, authorRow.id, gloss]);
    previous = draft.sequence;
    await db.query(`INSERT INTO hsk_draft_reviews (draft_sequence, submitted_by, reviewed_by, decision, reviewed_at)
      VALUES ($1, $2, $3, $4, CASE WHEN $4::text IS NULL THEN NULL ELSE now() END)`,
    [draft.sequence, authorRow.id, decision ? publisherRow.id : null, decision]);
    return versionUrl(draft.sequence);
  }
  const first = await prepare("已审批的释义一。", "approved");
  const second = await prepare("已审批的释义二。", "approved");
  const pending = await prepare("未审批的私有释义。", null);
  await author.page.goto(first);
  assert.equal(await publish(author.page).count(), 0);
  role("grant-publisher", publisher.email);
  await publisher.page.goto(pending);
  assert.equal(await publish(publisher.page).count(), 0);
  await guest.goto(word);
  assert.equal(await guest.getByRole("heading", { name: "还是", exact: true }).count(), 0);

  await publisher.page.goto(first);
  role("revoke-publisher", publisher.email);
  await publish(publisher.page).click();
  await publisher.page.waitForURL(first + "?publication=unavailable#publication");
  await guest.reload();
  assert.equal(await guest.getByRole("heading", { name: "还是", exact: true }).count(), 0);

  role("grant-publisher", publisher.email);
  await publisher.page.goto(first);
  await publish(publisher.page).click();
  await publisher.page.waitForURL(first + "?publication=done#publication");
  await guest.reload();
  await guest.getByText("已审批的释义一。", { exact: true }).waitFor();
  assert.equal(await guest.getByText(/Private draft author|Private publisher|未审批的私有释义/).count(), 0);

  const stale = await publisher.page.context().newPage();
  await stale.goto(first);
  await withdraw(stale).waitFor();
  await publisher.page.goto(second);
  await publish(publisher.page).click();
  await publisher.page.waitForURL(second + "?publication=done#publication");
  await withdraw(stale).click();
  await stale.waitForURL(first + "?publication=unavailable#publication");
  await guest.reload();
  await guest.getByText("已审批的释义二。", { exact: true }).waitFor();

  await withdraw(publisher.page).click();
  await publisher.page.waitForURL(second + "?publication=done#publication");
  await panel(publisher.page).getByText("No active publication", { exact: true }).waitFor();
  await guest.reload();
  assert.equal(await guest.getByRole("heading", { name: "还是", exact: true }).count(), 0);
  const { rows: events } = await db.query("SELECT action FROM hsk_word_publication_events ORDER BY sequence");
  assert.deepEqual(events.map(({ action }) => action), ["publish", "publish", "withdraw"]);
  role("revoke", author.email);
  role("revoke", publisher.email);
  console.log("Passed: role and approval restrictions, public data access, switching versions, stale withdrawal rejection, withdrawal and audit.");
} finally {
  await browser.close();
  await db.end();
}
