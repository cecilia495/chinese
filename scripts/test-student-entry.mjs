import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const base = process.env.STUDENT_TEST_URL || "http://127.0.0.1:3764/chinese";
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  for (const width of [375, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 850 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(base + "/");
    assert.equal(await page.locator("main a.button").count(), 1);
    assert.equal(await page.locator("main nav a").count(), 2);
    await page.getByRole("link", { name: "开始说中文", exact: true }).click();
    await page.waitForURL("**/start/");
    assert.equal(await page.locator("main form select").count(), 2);
    assert.equal(await page.locator("select[name=experience] option").count(), 5);
    await page.locator("select[name=language]").selectOption("ar");
    await page.getByRole("button", { name: "ابدأ التحدّث بالصينية", exact: true }).waitFor();
    await page.locator("select[name=experience]").selectOption("unsure");
    await page.getByRole("button", { name: "ابدأ التحدّث بالصينية", exact: true }).click();
    await page.waitForURL("**/learn/food-drink/");
    await page.waitForFunction(() => document.documentElement.dir === "rtl");
    await page.getByRole("button", { name: "استمع بالماندرين", exact: true }).click();
    await page.waitForFunction(() => document.querySelector("audio")?.currentTime > .1);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.goto(base + "/");
    await page.getByRole("link", { name: "ابدأ التحدّث بالصينية", exact: true }).click();
    await page.waitForURL("**/learn/food-drink/");

    await page.goto(base + "/learn/2/");
    await page.getByRole("button", { name: "متابعة", exact: true }).click();
    await page.goto(base + "/");
    await page.getByRole("link", { name: "تابع التمرين", exact: true }).click();
    await page.getByRole("heading", { name: "استمع إلى الحوار", exact: true }).waitFor();
    await page.goto(base + "/topics/");
    assert.equal(await page.locator("main article, main details").count(), 8);
    for (const code of ["zh", "en", "fr", "ru", "ar", "es"]) {
      await page.locator(".header-controls select").selectOption(code);
      await page.waitForFunction((lang) => document.documentElement.lang === lang, code === "zh" ? "zh-Hans" : code);
    }
    assert.deepEqual(errors, []);
    console.log(width + "px: two-question setup, six languages, RTL, audio, one-click return, and course resume passed");
    await page.close();
  }

  const advanced = await browser.newPage();
  await advanced.goto(base + "/start/");
  await advanced.locator("select[name=experience]").selectOption("hsk4-6");
  await advanced.getByRole("button", { name: "开始说中文", exact: true }).click();
  await advanced.waitForURL("**/topics/");
  await advanced.getByText("目前开放 HSK 1–3 的引导练习。你可以先任选一个话题体验。", { exact: true }).waitFor();
  console.log("Advanced selection states the available guided levels and offers topics.");
} finally {
  await browser.close();
}
