import assert from "node:assert/strict";
import { chromium } from "playwright";
import { base, owner } from "./api-helper.mjs";
import { roleNames } from "../lib/app-design.ts";

// The glass layer is optional. Every interaction must also work on a narrow
// phone with WebGL disabled and the user's motion preference respected.
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--mute-audio", "--disable-webgl"],
});
const tutor = await owner();
const errors = [];
let p;
async function fit(label) {
  await p.evaluate(() => document.fonts.ready);
  const leaks = await p.evaluate(() => {
    const targets = [
      document.documentElement,
      ...document.querySelectorAll(
        ".ed-shell,.ed-stage,.ed-fields,.pa-controls,.pa-preview",
      ),
    ];
    return targets
      .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
      .map((el) => [
        el.className || el.nodeName,
        el.scrollWidth,
        el.clientWidth,
      ]);
  });
  assert.deepEqual(leaks, [], label);
}
async function choose(root, name) {
  const option = root.getByRole("radio", { name, exact: true });
  await option.tap();
  await option.and(root.locator("[aria-checked=true]")).waitFor();
}
try {
  await tutor.register();
  p = await browser.newPage({
    baseURL: base,
    viewport: { width: 320, height: 760 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
    locale: "ru-RU",
    storageState: await tutor.ctx.storageState(),
  });
  p.setDefaultTimeout(8000);
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("/");
  assert.equal(
    await p.evaluate(
      () => !!document.createElement("canvas").getContext("webgl2"),
    ),
    false,
  );
  await choose(p.locator("#family"), "Родитель");
  await p
    .locator("#family")
    .getByRole("button", { name: "Открыть кабинет родителя" })
    .waitFor();
  await choose(p.locator("#family"), "Ученик");
  await choose(p.locator("#pricing"), "Год");
  await p
    .locator("#pricing .p-rate")
    .last()
    .getByText(/49\s*900/)
    .first()
    .waitFor();
  await fit("Годовая скидка");
  await p.goto("/studio");
  const tab = (name) =>
    p
      .locator(".ed-mobile-tabs")
      .getByRole("button", { name, exact: true })
      .tap();
  await tab("PWA");
  await fit("Предпросмотр PWA");
  await tab("Настроить");
  const controls = p.locator(".pa-controls");
  const enable = controls.getByRole("switch", {
    name: "Включить в публикацию",
  });
  await enable.tap();
  assert.equal(await enable.getAttribute("aria-checked"), "true");
  const appName = "Итальянский с Дарьей";
  await controls
    .getByLabel("Название приложения", { exact: true })
    .fill(appName);
  await choose(controls, "Тёплый");
  await choose(controls, "Список");
  await fit("Внешний вид");
  await choose(controls, "Разделы");
  for (const title of Object.values(roleNames)) {
    await choose(controls, title);
    await controls
      .getByLabel("Заголовок экрана", { exact: true })
      .fill("Встречи · " + title);
    await fit(title);
  }
  await p.getByRole("button", { name: "Готово", exact: true }).tap();
  await p
    .locator(".pa-preview")
    .getByText("Встречи · Родитель", { exact: true })
    .waitFor();
  await fit("После сохранения");
  const w = await tutor.api("space");
  assert.equal(w.active, false);
  assert.equal(w.draft.app.enabled, true);
  assert.equal(w.draft.app.name, appName);
  assert.equal(w.draft.app.theme, "warm");
  assert.equal(w.draft.app.layout, "list");
  for (const [id, title] of Object.entries(roleNames))
    assert.equal(w.draft.app.screens[id].heading, "Встречи · " + title);
  await p.reload();
  await tab("PWA");
  for (const title of Object.values(roleNames)) {
    await choose(p.locator(".pa-preview"), title);
    await p
      .locator(".pa-preview")
      .getByText("Встречи · " + title, { exact: true })
      .waitFor();
    await fit("Сохранённый экран " + title);
  }
  assert.deepEqual(errors, []);
  console.log(
    "Liquid Glass · 320 px, касания, без WebGL, уменьшение движения. Смена роли, тарифы и редактирование трёх экранов PWA сохранены.",
  );
} catch (e) {
  await p
    ?.screenshot({ path: ".local/builder-qa/glass-error.png" })
    .catch(() => {});
  console.error(errors);
  throw e;
} finally {
  await browser.close();
  await tutor.close();
}
