import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import pg from "pg";

const base = process.env.PUBLIC_CATALOG_TEST_URL || "http://127.0.0.1:3763";
if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL to the isolated test database.");
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});

try {
  await db.connect();
  const page = await browser.newPage({ viewport: { width: 375, height: 850 } });
  const path = base + "/curriculum/words";
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(base);
  await page.getByRole("link", { name: "Published HSK vocabulary", exact: true }).click();
  await page.waitForURL(path);
  await page.getByText("No teaching entries have been published yet.", { exact: true }).waitFor();

  const insert = async (serial, gloss, decision, publish) => {
    const { rows: [{ sequence }] } = await db.query(`INSERT INTO hsk_word_drafts
      (submission_id, word_serial, previous_sequence, gloss, example)
      VALUES (gen_random_uuid(), $1, 0, $2, '你想喝茶还是喝水？') RETURNING sequence`, [serial, gloss]);
    await db.query(`INSERT INTO hsk_draft_reviews (draft_sequence, decision, reviewed_at, note)
      VALUES ($1, $2, CASE WHEN $2::text IS NULL THEN NULL ELSE now() END, 'Internal review note')`, [sequence, decision]);
    if (publish) await db.query("INSERT INTO hsk_word_publications (word_serial, draft_sequence) VALUES ($1, $2)", [serial, sequence]);
  };
  for (let serial = 1; serial <= 31; serial++) await insert(serial, "公开测试释义", "approved", true);
  await insert(352, "在两个或多个选项之间选择。", "approved", true);
  await insert(353, "未公开内容", "approved", false);
  await insert(354, "草稿内容", null, false);

  await page.reload();
  await page.getByText("Matching entries · 32", { exact: true }).waitFor();
  assert.equal(await page.locator(".learning-list li").count(), 30);
  await page.getByRole("link", { name: "Next page" }).click();
  await page.waitForURL(path + "?page=2");
  assert.equal(await page.locator(".learning-list li").count(), 2);
  await page.getByRole("searchbox").fill("haishi");
  await page.locator("select[name=level]").selectOption("2");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page.getByText("Matching entries · 1", { exact: true }).waitFor();
  await page.getByRole("link", { name: /还是/ }).click();
  await page.waitForURL(path + "/352");
  await page.getByText("在两个或多个选项之间选择。", { exact: true }).waitFor();
  await page.getByText("你想喝茶还是喝水？", { exact: true }).waitFor();
  assert.equal(await page.getByText(/Internal review note|未公开内容|草稿内容/).count(), 0);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

  for (const serial of [353, 354]) {
    await page.goto(path + "/" + serial);
    assert.equal(await page.locator("dl").count(), 0);
  }
  await db.query("UPDATE hsk_word_publications SET draft_sequence = NULL WHERE word_serial = 352");
  await page.goto(path + "?q=haishi&level=2");
  await page.getByText("No entries match your filters.", { exact: true }).waitFor();
  await page.goto(path + "/352");
  assert.equal(await page.locator("dl").count(), 0);
  assert.deepEqual(errors, []);
  console.log("Passed: public entry, empty state, 32 published words, pagination, pinyin and level, private data exclusion, withdrawal, mobile layout.");
} finally {
  await browser.close();
  await db.end();
}
