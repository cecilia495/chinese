import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import pg from "pg";
import { chromium } from "playwright-core";

const base = process.env.BETA_TEST_URL;
const dbUrl = process.env.BETA_TEST_DATABASE_URL;
const wav = process.env.BETA_TEST_WAV;
if (!base || !dbUrl || !wav || new URL(base).hostname !== "127.0.0.1" || new URL(dbUrl).hostname !== "127.0.0.1") {
  throw new Error("Supply BETA_TEST_URL, BETA_TEST_DATABASE_URL and BETA_TEST_WAV for a disposable loopback deployment.");
}
const database = new pg.Pool({ connectionString: dbUrl });
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-audio-capture=${wav}`],
});
try {
  const student = await browser.newContext({ viewport: { width: 375, height: 820 } });
  const teacher = await browser.newContext();
  const page = await student.newPage();
  const admin = await teacher.newPage();
  const post = (ctx, route, data) => ctx.request.post(base + route, { headers: { Origin: base }, data });

  async function signup(ctx, name) {
    const credentials = { email: randomUUID() + "@example.test", password: randomUUID() };
    const response = await post(ctx, "/api/auth/sign-up/email", { name, ...credentials });
    assert.equal(response.status(), 200);
    return { id: (await response.json()).user.id, credentials };
  }
  const learner = await signup(student, "Beta student");
  const publisher = await signup(teacher, "Beta teacher");
  await page.goto(base + "/settings");
  await page.locator("#level").selectOption("2");
  await page.locator("form.preferences button[type=submit]").click();
  await page.waitForURL(base + "/");
  await page.goto(base + "/");
  assert.equal(await page.locator(".student-mobile-nav:visible").count(), 1);
  assert.equal(await page.locator(".site-footer:visible").count(), 0);
  await page.goto(base + "/learn/hsk1");
  await page.waitForURL("**/learn/topics?level=1");
  assert.equal(await page.getByRole("link", { name: "开始学习", exact: true }).count(), 0);
  await page.goto(base + "/learn/hsk2");
  await page.waitForURL("**/learn/topics?level=2");
  assert.equal(await page.getByRole("link", { name: "开始学习", exact: true }).count(), 0);
  assert.equal((await post(student, "/api/learn/hsk2", {})).status(), 404);
  await page.goto(base + "/teacher/courses");
  await page.waitForURL("**/teacher");
  await page.goto(base + "/teacher/courses/materials?unit=1");
  await page.waitForURL("**/teacher");
  assert.equal((await student.request.get(base + "/api/teacher/export?format=json")).status(), 403);

  await database.query("INSERT INTO teacher_roles (user_id) VALUES ($1)", [publisher.id]);
  await database.query("INSERT INTO curriculum_publisher_roles (user_id) VALUES ($1)", [publisher.id]);
  await database.query("INSERT INTO teacher_students (teacher_id, learner_id) VALUES ($1, $2)", [publisher.id, learner.id]);
  await admin.goto(base + "/teacher/courses");
  await admin.getByRole("link", { name: "查看 40 单元审校素材" }).click();
  await admin.getByRole("heading", { name: "HSK 1 教材审校素材" }).waitFor();
  await admin.getByRole("link", { name: "第 1 单元 · 问候与称呼", exact: true }).click();
  await admin.getByRole("heading", { name: "第 1 单元 · 问候与称呼", exact: true }).waitFor();
  assert.equal(await admin.getByRole("button", { name: "批准并发布" }).count(), 0);
  await admin.goto(base + "/teacher/courses");
  await admin.getByRole("link", { name: "打开审校" }).click();
  await admin.getByRole("heading", { name: "点主食和茶", exact: true }).waitFor();
  await admin.goto(base + "/teacher/courses");
  await admin.locator('input[name="reviewed"]').check();
  await admin.getByRole("button", { name: "批准并发布" }).click();
  await admin.getByText("已发布", { exact: true }).waitFor();
  await admin.getByRole("button", { name: "布置课程" }).click();
  await admin.getByText("已布置", { exact: true }).waitFor();

  // Disposable data exercises the real batch import and publication actions.
  const translations = ["茶", "tea", "thé", "чай", "شاي", "té"];
  const course = {
    id: "test-tea", level: 1, topic: "L1-food",
    lesson: {
      title: ["茶课测试", ...translations.slice(1)], grammar: translations, passageLength: 1,
      words: [{ serial: 17, text: "茶", pinyin: "chá", meaning: translations, audio: "/audio/dining/pilot/word-tea.mp3", example: 0, review: false }],
      phrases: [{ text: "喝茶", pinyin: "hē chá", translation: translations, audio: "/audio/dining/pilot/phrase-tea.mp3", example: 0 }],
      lines: [{ text: "我想喝茶。谢谢！", pinyin: "Wǒ xiǎng hē chá. Xièxie!", translation: translations, audio: "/audio/dining/pilot/line-4.mp3" }],
    },
  };
  await admin.goto(base + "/teacher/courses/library");
  async function upload(courses) {
    await admin.locator('input[type="file"]').setInputFiles({
      name: "courses.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(courses)),
    });
    await admin.getByRole("button", { name: "检查并导入草稿" }).click();
  }
  const invalid = structuredClone(course);
  invalid.id = "test-invalid-tea";
  invalid.lesson.words[0].audio = invalid.lesson.lines[0].audio;
  await upload([course, invalid]);
  await admin.waitForURL("**/library?result=invalid");
  assert.equal((await database.query("SELECT 1 FROM curriculum_lesson_revisions")).rowCount, 0);
  await upload([course]);
  await admin.waitForURL("**/library?result=imported");
  const draft = await admin.getByRole("link", { name: /茶课测试/ }).getAttribute("href");
  assert.equal((await student.request.get(base + draft)).status(), 404);
  assert.equal((await student.request.get(base + "/learn/course/test-tea")).status(), 404);
  assert.equal((await teacher.request.get(base + draft)).status(), 200);
  await admin.getByRole("checkbox", { name: "选中这个版本" }).check();
  await admin.locator('input[name="reviewed"]').check();
  await admin.getByRole("button", { name: "批量发布所选版本" }).click();
  await admin.waitForURL("**/library?result=published");
  await page.goto(base + "/learn/topics?level=1");
  await page.getByRole("link", { name: "茶课测试" }).click();
  await page.getByRole("button", { name: "茶", exact: true }).click();
  await page.getByRole("button", { name: "茶", exact: true }).last().click();
  await page.waitForFunction(() => document.querySelector("article > audio").currentTime > 0.12);
  assert.equal((await database.query("SELECT 1 FROM curriculum_lesson_views WHERE lesson_id = 'test-tea'")).rowCount, 1);
  for (const level of [2, 3, 4, 5, 6, 7, 8, 9]) {
    await page.goto(base + "/learn/topics?level=" + level);
    assert.ok(await page.locator("section.lesson ul.learning-list > li").count() >= 14);
  }

  await page.goto(base + "/learn/topics?level=1");
  await page.getByRole("link", { name: "开始学习", exact: true }).click();
  const lesson = page.locator("article");
  assert.equal(await lesson.locator('[lang="zh-Latn"]').count(), 0);
  await lesson.getByRole("button", { name: "面条儿", exact: true }).focus();
  await page.keyboard.press("Enter");
  await lesson.getByRole("button", { name: "米饭", exact: true }).click();
  const openedCards = lesson.locator('li > button[aria-expanded="true"]');
  assert.equal(await openedCards.count(), 2);

  async function play(name, clip) {
    await lesson.getByRole("button", { name, exact: true }).first().click();
    await page.waitForFunction((file) => {
      const audio = document.querySelector("article > audio");
      return audio.src.endsWith(file + ".mp3") && audio.currentTime > 0.12;
    }, clip);
  }
  await play("面条儿", "word-noodles");
  assert.equal(await openedCards.count(), 2);
  await lesson.getByRole("button", { name: "搭配", exact: true }).click();
  await play("吃面条儿", "phrase-noodles");
  await lesson.getByRole("button", { name: "课文", exact: true }).click();
  await play("你好！你想吃什么？", "line-1");

  await lesson.locator("details summary").first().click();
  for (const language of ["en", "ru", "ar", "es", "fr"]) {
    await lesson.locator("details select").first().selectOption(language);
    await page.waitForFunction((value) => document.querySelector("article").lang === value, language);
    assert.equal(await lesson.getAttribute("dir"), language === "ar" ? "rtl" : "ltr");
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await lesson.getByRole("button", { name: "Répétition facultative" }).click();
  await lesson.getByRole("button", { name: "Enregistrer", exact: true }).click();
  const stop = lesson.getByRole("button", { name: "Arrêter", exact: true });
  await stop.waitFor();
  await page.waitForTimeout(3500);
  await stop.click();
  await lesson.getByRole("button", { name: "Transcrire", exact: true }).click();
  await lesson.getByText(/Texte reconnu.*面条/).waitFor();
  await lesson.getByRole("button", { name: "Répétition facultative" }).click();
  assert.equal(await lesson.locator(".recorder").count(), 0);

  const start = async (kind, retryOf) => {
    const result = await post(student, "/api/practice", { action: "start", kind, retryOf });
    assert.equal(result.status(), 200);
    const { session } = await result.json();
    assert.equal(session.level, kind === "topic" ? "1" : "2");
    return session;
  };
  const session = await start("topic");
  const reply = await post(student, "/api/practice", {
    action: "reply", id: session.id, revision: session.revision, learner: "我想吃面条儿",
  });
  assert.equal(reply.status(), 200);
  const updated = (await reply.json()).session;
  assert.equal(updated.turns[0].reply, "你想吃什么？"); // The fixture attempts an out-of-level reply.
  const finish = await post(student, "/api/practice", { action: "finish", id: session.id, revision: updated.revision, withSummary: true });
  assert.equal(finish.status(), 200);
  assert.equal((await finish.json()).session.topicFeedback.evidence, "我想吃面条儿");
  const retry = await start("topic", session.id);
  assert.equal(retry.opening, "你想喝什么？");
  await start("chat");

  const other = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  assert.equal((await post(other, "/api/auth/sign-in/email", learner.credentials)).status(), 200);
  const loaded = await post(other, "/api/practice", { action: "load", id: session.id });
  assert.equal((await loaded.json()).session.topicFeedback.strength, "Vous avez commandé.");
  const returning = await other.newPage();
  await returning.goto(base + "/learn/hsk1");
  assert.equal(await returning.locator("article").getAttribute("lang"), "fr");
  await returning.goto(base + "/progress");
  await returning.locator('a[href="/learn/course/test-tea"]').waitFor();
  await returning.getByText("老师布置", { exact: false }).waitFor();
  await admin.goto(base + "/teacher/courses");
  await admin.getByText(/已访问/).waitFor();
  console.log("HSK 1 beta: approval, assignment, access, cards, D/E audio, five locales, transcription, HSK 1 response guard and saved feedback passed.");
} finally {
  await browser.close();
  await database.end();
}
