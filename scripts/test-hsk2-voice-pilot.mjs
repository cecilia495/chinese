import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { chromium } from "playwright-core";
const base = process.env.VOICE_PILOT_URL || "http://127.0.0.1:3750";
const recording = process.env.VOICE_PILOT_WAV;
if (!recording) throw new Error("Set VOICE_PILOT_WAV to the absolute path of a Mandarin WAV that mentions fish and rice.");
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream",
    `--use-file-for-fake-audio-capture=${recording}`],
});
try {
  const context = await browser.newContext({viewport:{width:375,height:820}});
  const signup = await context.request.post(base + "/api/auth/sign-up/email", {
    headers: {Origin: base},
    data: {email: randomUUID()+"@example.test",name:"HSK 2 pilot",password:randomUUID()},
  });
  assert.equal(signup.status(),200);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(base + "/settings");
  await page.locator("select[name=locale]").selectOption("en");
  await page.locator("select[name=level]").selectOption("2");
  await page.locator("form.preferences button[type=submit]").click();
  await page.waitForURL(base + "/");
  await page.goto(base + "/topics");
  await page.getByText("Ask for the total and confirm your order.",{exact:true}).waitFor();
  await page.getByRole("button",{name:"Start conversation",exact:true}).click();
  const message = page.locator("#practice-message");
  await page.getByRole("button", { name: "Type a reply", exact: true }).waitFor();
  assert.equal(await message.count(), 0);
  await page.getByRole("button", { name: "Type a reply", exact: true }).click();
  await message.waitFor();
  await page.getByRole("button", { name: "Hide text input", exact: true }).click();
  assert.equal(await message.count(), 0);

  let injectedFailure = false;
  await page.route("**/api/practice/speech", async route => {
    if (!injectedFailure && route.request().headers()["content-type"]?.startsWith("multipart/")) {
      injectedFailure = true;
      await route.fulfill({status:502,contentType:"application/json",body:'{"ok":false}'});
    } else await route.continue();
  });
  await page.getByRole("button",{name:"Start recording",exact:true}).click();
  const stop = page.getByRole("button",{name:"Stop recording",exact:true});
  await stop.waitFor();
  await page.waitForTimeout(3500);
  await stop.click();
  const transcribe = page.getByRole("button",{name:"Transcribe recording",exact:true});
  await transcribe.click();
  await page.getByText(/Your recording could not be transcribed/).waitFor();
  await transcribe.click();
  await page.getByText("Review the transcript before sending.",{exact:true}).waitFor();
  assert.match(await message.inputValue(),/鱼.*米饭/);
  await page.getByRole("button",{name:"Send",exact:true}).click();
  await page.locator(".practice-current").getByText("好的，你还想要什么？",{exact:true}).waitFor();
  await message.fill("我要两份，一共多少钱？");
  await page.getByRole("button",{name:"Send",exact:true}).click();
  await page.waitForFunction(()=>document.querySelectorAll(".practice-transcript > li").length===3);
  await page.getByText("Help", { exact: true }).click();
  await page.getByRole("button",{name:"Play reply",exact:true}).click();
  await page.waitForFunction(()=>document.querySelector(".practice-panel > audio")?.currentTime > .1);
  await page.getByRole("button",{name:"End practice",exact:true}).click();
  const summary = page.locator(".practice-summary");
  await summary.getByText("Partially completed",{exact:true}).waitFor();
  await summary.getByText("一共多少钱",{exact:true}).waitFor();
  await summary.getByText("You stated what you wanted.",{exact:true}).waitFor();
  assert.equal(await summary.locator("ul > li").count(),1);
  const nextQuestion = "今天有包子，你想要几个？";
  await summary.getByText(nextQuestion,{exact:true}).waitFor();
  await page.reload();
  await summary.getByText(nextQuestion,{exact:true}).waitFor();
  await page.getByRole("button",{name:"Practice again",exact:true}).click();
  await page.locator(".practice-current").getByText(nextQuestion,{exact:true}).waitFor();
  assert.deepEqual(errors,[]);
  console.log("Passed HSK 2 phone-width pilot: local ASR and TTS, ASR error and same-audio retry, two fixture chat turns, structured feedback, reload, and a linked retry question.");
} finally {await browser.close();}
