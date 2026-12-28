import { base, random } from "./api-helper.mjs";
import { previewBrowser } from "./preview-browser.mjs";
import assert from "node:assert/strict";
const browser = await previewBrowser();
const errors = [];
const page = await browser.newPage({
  baseURL: base,
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  locale: "ru-RU",
  reducedMotion: "reduce",
});
const click = async (name, parent = page) =>
  parent.getByRole("button", { name, exact: true }).click();
const fill = async (name, value, parent = page) =>
  parent.getByLabel(name, { exact: true }).fill(value);
const shot = async (key) => page.screenshot({ path: ".local/" + key + ".png" });
page.setDefaultTimeout(6500);
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text().slice(0, 240));
});
const slug = "s" + random();
try {
  await page.goto("/studio?plan=site");
  await page.waitForURL("**/register?plan=site");
  await fill("Ваше имя", "Марина Александровна");
  await fill("Электронная почта", slug + "@example.invalid");
  await fill("Пароль", random());
  await page.locator("input[name=terms]").check();
  await page.locator("input[name=processing]").check();
  await click("Зарегистрироваться");
  await page.waitForURL("**/studio");
  await click("Блоки");
  await page.locator(".ed-pick").first().click();
  await fill("Ваше имя", "Марина Александровна");
  await fill("Предмет", "Информатика");
  await fill("Заголовок", "Разбираемся в программировании");
  await click("Готово");
  await click("Стиль");
  await page.locator(".ed-themes button", { hasText: "Атлас" }).click();
  await shot("small-theme");
  await click("Готово");
  await click("Запись", page.locator(".ed-mobile-tabs"));
  await fill("ВКонтакте", "https://vk.com/example");
  await click("Готово");
  await click("Блоки");
  await click("Добавить блок");
  await click("Текст", page.locator(".ed-library"));
  await fill("Заголовок", "Летняя программа");
  await fill("Текст", "Практика на простых задачах");
  await click("Выше");
  await click("Готово");
  await page
    .getByRole("button", { name: "Готово", exact: true })
    .waitFor({ state: "hidden" });
  await page.reload();
  await page.locator(".t-part h2", { hasText: "Летняя программа" }).waitFor();
  await click("Просмотр");
  await shot("small-preview");
  await click("Опубликовать");
  await fill("Адрес сайта", slug);
  await page.locator("input[name=distribute]").check();
  await click("К тестовой оплате");
  await click("Оплатить и опубликовать");
  await page.getByText("Сайт опубликован", { exact: true }).waitFor();
  await page.locator('dialog .emotion-cat[data-mood="happy"] svg').waitFor();
  await shot("small-published");
  await click("Закрыть");
  await click("Готово");
  await page.goto("/t/" + slug);
  await page
    .getByRole("heading", { name: "Разбираемся в программировании" })
    .waitFor();
  assert.equal(
    await page.locator(".t-hero a").getAttribute("href"),
    "https://vk.com/example",
  );
  assert.equal(await page.locator(".booking").count(), 0);
  await shot("small-live");
  for (const [route, w] of [
    ["/t/" + slug, 320],
    ["/studio", 320],
    ["/account", 320],
    ["/pricing", 320],
    ["/studio", 768],
    ["/studio", 900],
    ["/account", 940],
    ["/t/" + slug, 1024],
  ]) {
    await page.setViewportSize({ width: w, height: 820 });
    await page.goto(route);
    await page.evaluate(() => document.fonts.ready);
    const size = await page.evaluate(() => ({
      vw: innerWidth,
      html: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
      top: document.querySelector(".ed-bar")?.scrollWidth,
    }));
    assert.ok(
      Math.max(size.html, size.body, size.top || 0) <= w + 1,
      route + " " + w + " " + JSON.stringify(size),
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    "Бесплатная регистрация, мобильная перестановка блоков, оформление, один мессенджер и публикация на телефоне. Проверка ширины 320–1024 пройдена",
  );
} catch (e) {
  await shot("small-fail");
  console.error(
    e.message,
    errors,
    (await page.locator("body").innerText()).slice(0, 580),
  );
  process.exitCode = 1;
} finally {
  await browser.close();
}
