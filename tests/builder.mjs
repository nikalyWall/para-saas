import assert from "node:assert/strict";
import { checkText } from "./legibility.mjs";
import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { unzipSync, strFromU8 } from "fflate";
import { previewBrowser } from "./preview-browser.mjs";
import { base, owner, random } from "./api-helper.mjs";
import { block } from "../lib/site.ts";
import { legalEdition } from "../lib/legal.ts";
const tutor = await owner(),
  visitor = await owner(),
  other = await owner();
const slug = "math-" + random();
const browser = await previewBrowser();
const options = { baseURL: base, locale: "ru-RU", reducedMotion: "reduce" };
const errors = [];
const dir = ".local/builder-qa";
await fs.mkdir(dir, { recursive: true });
const shot = (p, name) => p.screenshot({ path: dir + "/" + name + ".png" });
const watch = (p) => {
  p.setDefaultTimeout(7500);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 200));
  });
  return p;
};
const button = (root, name) => root.getByRole("button", { name, exact: true });
const click = (root, name) => button(root, name).click();
const fill = (root, name, value) =>
  root.getByLabel(name, { exact: true }).fill(value);
const fit = async (p) => {
  await p.evaluate(() => document.fonts.ready);
  const widths = await p.evaluate(() => [
    innerWidth,
    document.documentElement.scrollWidth,
    ...Array.from(document.querySelectorAll(".ed-fields,.ed-bar,.teacher-page"))
      .filter((el) => el.clientWidth)
      .map((el) => el.scrollWidth - el.clientWidth),
  ]);
  assert.ok(
    widths[1] <= widths[0] + 1 && widths.slice(2).every((w) => w <= 1),
    JSON.stringify(widths),
  );
};
let p, guest;
try {
  await tutor.register("crm");
  p = watch(
    await browser.newPage({
      ...options,
      storageState: await tutor.ctx.storageState(),
      viewport: { width: 1440, height: 940 },
    }),
  );
  await p.goto("/studio");
  await click(p, "Шаблоны");
  await p
    .locator(".ed-template-options button", { hasText: "Подготовка к ЕГЭ" })
    .click();
  await shot(p, "templates-exam");
  await click(p, "Применить шаблон");
  const heading = p.locator(".ed-canvas h1 .t-write");
  await heading.fill("Алгебра и геометрия");
  await heading.press("End");
  await heading.pressSequentially(" без спешки");
  await heading.press("Enter");
  assert.equal(
    await p.getByLabel("Заголовок", { exact: true }).inputValue(),
    "Алгебра и геометрия без спешки",
  );
  await click(p, "Отменить");
  assert.match(await heading.innerText(), /Готовимся/);
  await click(p, "Повторить");
  assert.match(await heading.innerText(), /спешки/);
  const intro = p.locator(".ed-canvas .t-hero p .t-write");
  await intro.fill("Выберем тему.");
  await intro.press("Enter");
  await intro.pressSequentially("Составим план.");
  await intro.press("Enter");
  await intro.press("Enter");
  await intro.pressSequentially("Разберём задачи.");
  await intro.press("Escape");
  const lines = "Выберем тему.\nСоставим план.\n\nРазберём задачи.";
  assert.equal(
    await p.getByRole("textbox", { name: "Текст", exact: true }).inputValue(),
    lines,
  );
  await click(p, "Вставить блок после «Обложка»");
  await click(p.locator(".ed-library"), "Направления");
  await fill(p, "Направление 1", "Планиметрия");
  await click(p, "Дублировать блок");
  assert.equal(await p.locator('[data-kind="cards"]').count(), 2);
  await click(p, "Скрыть");
  assert.equal(await p.locator('[data-kind="cards"]').count(), 1);
  await fill(p, "Заголовок", "Скрытый материал 782");
  await click(p.locator(".ed-tabs"), "Стиль");
  await p.getByLabel("Форма кнопок").selectOption("square");
  await p.getByRole("slider", { name: "Размер заголовков" }).press("Home");
  await p.waitForFunction(
    () =>
      Number(
        document
          .querySelector(".ed-canvas .teacher-page")
          .style.getPropertyValue("--scale"),
      ) === 0.86,
  );
  await click(p.locator(".ed-tabs"), "Страницы");
  await click(p.locator(".ed-pages"), "Программа");
  await fill(p, "Название в меню", "Программа курса");
  await fill(p, "Адрес страницы", "course");
  await fill(p, "Заголовок вкладки", "Занятия · ЕГЭ");
  await fill(p, "Описание для ссылки", "Подробная программа курса");
  await click(p, "Дублировать страницу");
  await fill(p, "Название в меню", "Скрытая страница 721");
  await fill(p, "Адрес страницы", "private");
  await click(p.locator(".ed-pages"), "Программа курса");
  await click(p, "Редактировать блоки");
  await p.locator(".ed-pick").first().click();
  await fill(p, "Заголовок", "Как устроен курс");
  await p
    .locator(".ed-images input[type=file]")
    .setInputFiles("public/512.png");
  await p.getByText("Мои фото · 1", { exact: true }).waitFor();
  await click(p.locator(".ed-tabs"), "Запись");
  await fill(p, "Telegram", "@example_tutor");
  await p.getByLabel("Показывать календарь").check();
  await p.getByLabel("Заявка без выбора времени").check();
  await fill(p, "Название кнопки формы", "Задать вопрос об уроках");
  await click(p, "Опубликовать");
  await fill(p, "Адрес сайта", slug);
  await p.getByText("Адрес доступен", { exact: true }).waitFor();
  await p.locator("input[name=distribute]").check();
  await click(p, "К тестовой оплате");
  await click(p, "Оплатить и опубликовать");
  await p.getByText("Сайт опубликован", { exact: true }).waitFor();
  await click(p, "Закрыть");
  const w = await tutor.api("space");
  assert.equal(w.draft.pages.length, 2);
  assert.equal(w.draft.pages[0].blocks[0].title, "Как устроен курс");
  assert.equal(w.draft.blocks[0].title, "Алгебра и геометрия без спешки");
  assert.equal(w.draft.blocks[0].text, lines);
  assert.equal(w.draft.shape, "square");
  const pic = w.draft.pages[0].blocks[0].image;
  assert.ok(pic.startsWith("pic:"));
  await visitor.access("/picture/" + pic.slice(4));
  const live = "/t/" + slug;
  await visitor.access(live + "/private", 404);
  const raw = await (await visitor.access(live)).text();
  assert.ok(
    !raw.includes("Скрытый материал 782") &&
      !raw.includes("Скрытая страница 721"),
  );
  console.log(
    "Проверены изменения на холсте, отмена, дублирование, закрытые страницы, обложка и метаданные.",
  );
  await click(p, "Мой сайт");
  await click(p.locator("dialog"), "Экспорт и импорт");
  const save = async (name) => {
    const [download] = await Promise.all([
      p.waitForEvent("download"),
      click(p, name),
    ]);
    return fs.readFile(await download.path());
  };
  const draft = await save("Скачать черновик");
  assert.equal(JSON.parse(draft).pages.length, 2);
  const zipped = await save("Скачать сайт в ZIP");
  const files = unzipSync(zipped);
  assert.ok(
    files["index.html"] &&
      files["page-course.html"] &&
      !files["page-private.html"],
  );
  assert.ok(!strFromU8(files["index.html"]).includes("Скрытый материал 782"));
  const out = await fs.mkdtemp(path.join(dir, "export-"));
  try {
    for (const [name, data] of Object.entries(files)) {
      assert.match(name, /^(media\/)?[a-z0-9._-]+$/);
      await fs.mkdir(path.dirname(path.join(out, name)), { recursive: true });
      await fs.writeFile(path.join(out, name), data);
    }
    const offline = watch(await browser.newPage(options));
    await offline.context().setOffline(true);
    await offline.goto(pathToFileURL(path.resolve(out, "index.html")).href);
    await offline.getByRole("link", { name: "Посмотреть программу" }).click();
    await offline.locator("h1", { hasText: "Как устроен курс" }).waitFor();
    assert.equal(await offline.title(), "Занятия · ЕГЭ");
    assert.ok(
      await offline
        .locator(".t-art img")
        .evaluate((img) => img.complete && img.naturalWidth > 0),
    );
    assert.equal(
      await offline
        .locator(".t-hero")
        .evaluate((el) => getComputedStyle(el).display),
      "grid",
    );
    await offline.close();
  } finally {
    await fs.rm(out, { recursive: true, force: true });
  }
  await p.locator("dialog input[type=file]").setInputFiles({
    name: "copy.json",
    mimeType: "application/json",
    buffer: draft,
  });
  await click(p, "Заменить черновик");
  await p.getByText("Сохранено", { exact: true }).first().waitFor();
  await p.reload();
  await shot(p, "editor-saved");
  await click(p, "Планшет");
  await fit(p);
  await click(p, "Предпросмотр");
  await p.locator('[data-kind="course"] .t-primary').click();
  await p.locator(".time-grid button").first().click();
  assert.ok(await button(p, "Отправка доступна после публикации").isDisabled());
  assert.equal((await tutor.api("dashboard")).lessons.length, 0);
  await p.locator(".t-action").getByRole("button").click();
  await p.getByRole("heading", { name: "Как устроен курс" }).waitFor();
  console.log(
    "ZIP открыт без сервера. Проверены переходы, фото, стили, JSON и предпросмотр.",
  );
  guest = watch(
    await browser.newPage({
      ...options,
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    }),
  );
  await guest.goto(live);
  await guest.getByRole("link", { name: "Посмотреть программу" }).click();
  await guest.waitForURL("**/course");
  assert.equal(await guest.title(), "Занятия · ЕГЭ");
  assert.equal(
    await guest.locator('meta[name="description"]').getAttribute("content"),
    "Подробная программа курса",
  );
  await fit(guest);
  await shot(guest, "mobile-course");
  await guest.locator(".t-menu summary").click();
  await guest.locator(".t-menu").getByRole("link", { name: "Главная" }).click();
  await guest.waitForURL(base + live);
  await guest.locator('[data-kind="course"] .t-primary').click();
  await guest.locator(".time-grid button").first().waitFor();
  assert.match(
    await guest.locator(".booking h3").innerText(),
    /Разбор пробника.*45 мин.*1.125/,
  );
  await fit(guest);
  await shot(guest, "lesson-selection");
  await guest.locator(".time-grid button").first().click();
  await fill(guest, "Имя", "Тестовый ученик");
  await fill(
    guest.locator(".booking:not(.t-inquiry)"),
    "Телефон, почта или Telegram",
    "learner@example.invalid",
  );
  await guest.locator(".booking:not(.t-inquiry) input[name=agree]").check();
  await click(guest, "Отправить заявку");
  await guest.getByText("Заявка отправлена", { exact: true }).waitFor();
  const { lessons } = await tutor.api("dashboard");
  assert.equal(lessons.length, 1);
  assert.equal(lessons[0].subject, "Разбор пробника");
  assert.equal(lessons[0].minutes, 45);
  assert.equal(lessons[0].rate, 150000);
  console.log(
    "Из мобильной страницы в CRM поступило именно выбранное занятие с длительностью 45 минут.",
  );
  await click(guest, "Задать вопрос об уроках");
  const form = guest.locator(".t-inquiry");
  await fill(form, "Как к вам обращаться", "Мария");
  await fill(form, "Телефон, почта или Telegram", "maria@example.invalid");
  await fill(form, "Цель занятий", "Повторить геометрию перед экзаменом");
  await form.locator("input[name=agree]").check();
  await fit(guest);
  const event = guest.waitForRequest(
    (r) => r.method() === "POST" && r.postDataJSON()?.action === "inquiry",
  );
  await click(form, "Оставить заявку");
  await guest
    .getByText("Заявка передана репетитору", { exact: true })
    .waitFor();
  const data = (await event).postDataJSON();
  await visitor.api("inquiry", { ...data, agree: false }, 400);
  await visitor.api("inquiry", { ...data, revision: data.revision - 1 }, 409);
  await visitor.api("inquiry", data);
  const board = await tutor.api("dashboard");
  assert.equal(board.inquiries.length, 1);
  assert.equal(board.lessons.length, 1);
  assert.equal(board.cards.length, 0);
  assert.equal(board.inquiries[0].goal, "Повторить геометрию перед экзаменом");
  assert.ok(
    !(await (await visitor.access(live)).text()).includes(
      "maria@example.invalid",
    ),
  );
  let another = await other.register("crm");
  await other.publish(
    await other.store(another, {
      ...another.draft,
      slug: "other-" + random(),
      booking: true,
    }),
  );
  assert.equal((await other.api("dashboard")).inquiries.length, 0);
  const newCard = {
    id: board.inquiries[0].id,
    previous: "new",
    status: "converted",
  };
  await other.api("inquiryStatus", newCard, 404);
  await p.goto("/cabinet/crm");
  await click(p, "Заявки без выбора времени · 1");
  await p.locator(".crm-inquiries article").waitFor();
  const decline = button(p, "Отклонить");
  await checkText(decline);
  await shot(p, "crm-inbox");
  await decline.hover();
  await p.waitForTimeout(200);
  await checkText(decline);
  await click(p, "Связались");
  await p.getByText(/Связались ·/).waitFor();
  await click(p, "В архив");
  await click(p, "Завершённые · 1");
  await click(p, "Вернуть в работу");
  await click(p, "К открытым · 1");
  await p.setViewportSize({ width: 370, height: 840 });
  await fit(p);
  await shot(p, "crm-mobile-inquiry");
  await click(p, "Создать карточку ученика");
  await click(p, "Да, создать");
  await p.getByText("Карточка добавлена в раздел «Ученики»").waitFor();
  await tutor.api("inquiryStatus", newCard, 409);
  const updated = await tutor.api("dashboard");
  assert.equal(updated.cards.length, 1);
  assert.equal(updated.cards[0].name, "Мария");
  assert.equal(updated.inquiries[0].status, "converted");
  console.log(
    "Заявка без времени не заняла урок, не задублировалась и стала одной карточкой ученика в нужном кабинете.",
  );
  const old = await tutor.api("space");
  const next = structuredClone(old.draft);
  next.pages[0].visible = false;
  next.slug = slug + "-new";
  const course = next.blocks.find((b) => b.kind === "course");
  course.visible = false;
  let changed = await tutor.store(old, next);
  await tutor.api(
    "publish",
    { revision: changed.revision, distribute: true, edition: legalEdition },
    400,
  );
  next.blocks.find((b) => b.kind === "button").destination = "contact";
  changed = await tutor.store(changed, next);
  changed = await tutor.publish(changed);
  await visitor.access("/picture/" + pic.slice(4), 404);
  await visitor.access(live + "-new/course", 404);
  await visitor.api(
    "availability",
    { slug: next.slug, option: "home:" + course.id },
    409,
  );
  const foreign = await other.api("space");
  const gallery = block("gallery", "samples");
  gallery.items[0].image = pic;
  foreign.draft.blocks.splice(1, 0, gallery);
  await other.api(
    "save",
    { revision: foreign.revision, draft: foreign.draft },
    403,
  );
  const restored = await tutor.api("restore", {
    revision: changed.revision,
    version: w.published,
  });
  assert.equal(restored.draft.pages[0].visible, true);
  await tutor.publish(restored);
  await visitor.access(live + "/course");
  const redirected = await visitor.access(live + "-new/course", 307);
  assert.ok(redirected.headers().location.endsWith(live + "/course"));
  await visitor.access("/picture/" + pic.slice(4));
  assert.deepEqual(errors, []);
  console.log(
    "Скрытый урок недоступен. Проверены доступ к фото, восстановление всей версии и переадресация на вложенную страницу.",
  );
} catch (e) {
  console.error(errors);
  if (p) await shot(p, "failed-owner");
  if (guest) await shot(guest, "failed-visitor");
  throw e;
} finally {
  await browser.close();
  await Promise.all([tutor.close(), visitor.close(), other.close()]);
}
