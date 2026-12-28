// Regenerate the glass landing previews using the same guest demo that
// opens on click. No accounts or publication rights are needed.
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import sharp from "sharp";

const out = "public/studio/demo",
  url = "http://127.0.0.1:8965";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--mute-audio"],
});
const roles = { today: "Репетитор", student: "Ученик", family: "Родитель" };
async function capture(role, mobile, done) {
  const viewport = mobile
    ? { width: 390, height: 844 }
    : { width: 1376, height: 812 };
  const page = await browser.newPage({
    viewport,
    locale: "ru-RU",
    isMobile: mobile,
    hasTouch: mobile,
    timezoneId: "Europe/Moscow",
    deviceScaleFactor: mobile ? 2 : 1.5,
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(10000);
  await page.clock.setFixedTime(new Date("2026-12-28T07:20:00Z"));
  await page.goto(url);
  await page.locator("footer").waitFor();
  await page.waitForTimeout(450);
  if (done) {
    await page
      .locator("#lesson")
      .getByRole("button", { name: "Урок проведён", exact: true })
      .click();
    await page.locator("#lesson [data-mood=happy]").waitFor();
  }
  // Use the same viewport size as the illustration and only omit the
  // outer preview controls. The cabinet and lesson state come from React.
  const header = page.locator("header").first();
  await header
    .getByRole("button", { name: "Открыть демо", exact: true })
    .click();
  await header.getByRole("button", { name: roles[role], exact: true }).click();
  const trial = page.locator(".trial-viewport");
  await trial.locator("main h1").waitFor();
  const button = trial
    .locator(".look-roles")
    .getByRole("button", { name: roles[role], exact: true });
  // Each preview opens its role directly, including the completed-lesson state.
  await button.and(trial.locator("[aria-pressed=true]")).waitFor();
  await page.addStyleTag({
    content: `
    .para-landing dialog.para-dialog[open]{inset:0!important;width:100%!important;height:100%!important;border:0!important;border-radius:0!important}
    .para-dialog>div,.para-dialog .look-bar{display:none!important}
  `,
  });
  await trial.locator(".trial-scroll").evaluate((el) => {
    el.scrollTop = 0;
  });
  await page.mouse.move(1, 1);
  await page.evaluate(async () => {
    document.activeElement?.blur();
    await document.fonts.ready;
    await Promise.all(
      Array.from(document.querySelectorAll(".trial-body img")).map((img) =>
        img.decode(),
      ),
    );
  });
  await page.waitForTimeout(200);
  const name = role + (done ? "-done" : "") + (mobile ? "-mobile" : "");
  if (role !== "today")
    assert.doesNotMatch(
      await trial.innerText(),
      /К оплате|Остаток|Оплата|Внести оплату|₽/,
    );
  assert.equal(
    await trial
      .locator(".trial-scroll")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
    true,
  );
  if (role === "family" && done)
    await trial.getByText(/Последний урок прошёл/).waitFor();
  const image = await trial.screenshot({ animations: "disabled" });
  const info = await sharp(image)
    .webp({ quality: 92, smartSubsample: true })
    .toFile(out + "/" + name + ".webp");
  assert.deepEqual(
    [info.width, info.height],
    mobile ? [780, 1688] : [2064, 1218],
  );
  assert.deepEqual(errors, []);
  console.log(name, info.width, info.height);
  await page.close();
}
try {
  for (const role of Object.keys(roles)) {
    for (const mobile of role === "today" ? [false] : [false, true]) {
      for (const done of [false, true]) await capture(role, mobile, done);
    }
  }
} finally {
  await browser.close();
}
