import assert from "node:assert/strict";
import { previewBrowser } from "./preview-browser.mjs";
import { base, random, owner } from "./api-helper.mjs";
import { tx, pool } from "../lib/db.ts";
import { roleNames } from "../lib/app-design.ts";
import { lessonTemplates } from "../lib/site-presets.ts";
const browser = await previewBrowser();
const errors = [];
const devices = [];
async function open(width = 1440, storageState) {
  const p = await browser.newPage({
    baseURL: base,
    storageState,
    viewport: { width, height: width < 768 ? 844 : 930 },
    locale: "ru-RU",
    isMobile: width < 768,
    hasTouch: width < 768,
    reducedMotion: "reduce",
  });
  p.on("pageerror", (e) =>
    errors.push(new URL(p.url()).pathname + " · " + e.message),
  );
  p.on("request", (r) => {
    if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== base)
      errors.push("Неожиданный внешний запрос");
  });
  p.setDefaultTimeout(7500);
  return p;
}
async function shot(p, label) {
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  assert.ok(
    await p.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
    label + " ширина",
  );
  await p.screenshot({ path: ".local/builder-qa/" + label + ".png" });
}
const button = (p, name) => p.getByRole("button", { name, exact: true });
const click = (p, name) => button(p, name).click();
const fill = (p, name, value) =>
  p.getByLabel(name, { exact: true }).fill(value);
const radio = (p, name) => p.getByRole("radio", { name, exact: true }).click();
async function account(p, action = "space", fields = {}) {
  const r = await p.request.post("/api", {
    headers: { origin: base },
    data: { action, ...fields },
  });
  assert.equal(r.status(), 200, action);
  return r.json();
}
async function register(p, annual = false) {
  await p.locator("[name=name]").fill("Анна Белова");
  await p.locator("[name=email]").fill(random() + "@example.invalid");
  await p.locator("[name=password]").fill(random());
  for (const key of ["terms", "processing"])
    await p.locator("[name=" + key + "]").check();
  await click(p, "Зарегистрироваться");
  await p.waitForURL(annual ? "**/studio?term=year" : "**/studio");
  await p.locator(".ed-shell").waitFor();
  return account(p);
}
let current;
try {
  let p = (current = await open(390));
  await p.goto("/studio?plan=crm&term=year");
  await p.waitForURL("**/register?plan=crm&term=year");
  await p.goto("/");
  await p.locator(".para-subjects").getByRole("link", { name: "Физика" }).tap();
  await p.getByText("Ваш макет · Физика").waitFor();
  await shot(p, "phone-subject");
  let w = await register(p);
  assert.equal(w.draft.subject, "Физика");
  assert.equal(w.draft.blocks[0].title, "От опыта к формуле");
  await shot(p, "phone-builder");
  await p.close();
  p = current = await open();
  await p.goto("/");
  await p.getByRole("link", { name: "Примеры сайтов" }).click();
  await radio(p.locator("#examples"), "Творчество");
  await p.getByText(lessonTemplates.creative.title, { exact: true }).waitFor();
  await shot(p, "examples-creative");
  await p.getByRole("link", { name: "Начать с этого макета" }).click();
  await p.getByText("Ваш макет · Творческие занятия").waitFor();
  w = await register(p);
  assert.equal(w.draft.image, lessonTemplates.creative.image);
  assert.equal(w.draft.look, "creative");
  assert.equal(
    w.draft.blocks.find((b) => b.kind === "game")?.game.kind,
    "phrase",
  );
  assert.equal(w.draft.theme, "linen");
  assert.equal(w.active, false);
  await p.close();
  console.log(
    "Предмет с телефона и творческий шаблон открыли после регистрации нужный макет.",
  );
  p = current = await open();
  await p.goto("/#pricing");
  await radio(p, "Год");
  for (const [index, price] of [9900, 29900, 49900].entries()) {
    const article = p.locator(".p-prices article").nth(index);
    assert.ok(
      (await article.locator(".p-rate").innerText())
        .replace(/\s/g, "")
        .startsWith(price + "₽/год"),
    );
    assert.ok(
      (await article.locator(".para-saving").innerText())
        .replace(/\s/g, "")
        .includes("Экономия" + price / 5 + "₽"),
    );
  }
  await shot(p, "annual-offers");
  await p.locator('[data-plan="full"] a.p-choose').click();
  await p.waitForURL("**/register?plan=full&term=year");
  w = await register(p, true);
  assert.equal(w.orders.length, 0);
  const landing = await p.request.get("/cabinet", { maxRedirects: 0 });
  assert.equal(landing.headers().location, "/studio");
  await shot(p, "website-builder");
  await click(p, "Настроить запись");
  await fill(p, "Публичная почта", "lesson@example.invalid");
  await p.getByLabel("Заявка без выбора времени").check();
  await click(p.locator(".ed-tabs"), "Блоки");
  await click(p, "Проверить макет сайта");
  await p.locator('[data-preview="true"]').first().waitFor();
  await click(p, "В редактор");
  await radio(p.locator(".ed-modes"), "Приложение");
  const controls = p.locator(".pa-controls");
  await controls.getByRole("switch", { name: "Включить в публикацию" }).click();
  await fill(controls, "Название приложения", "Алгебра с Анной");
  await fill(controls, "Подпись иконки", "Алгебра");
  await click(controls, "Сумма");
  await click(controls, "Фиолетовый");
  await radio(controls, "Тёмный");
  await radio(controls, "Список");
  await radio(controls, "Разделы");
  const headings = {
    teacher: "Мои уроки сегодня",
    student: "Моя алгебра",
    parent: "Занятия ребёнка",
  };
  for (const [role, title] of Object.entries(headings)) {
    await radio(controls, roleNames[role]);
    await fill(controls, "Заголовок экрана", title);
    await p.locator(".pa-hero h1", { hasText: title }).waitFor();
    if (role === "student") {
      await fill(controls, "Подпись · Онлайн-урок", "Мой видеокласс");
      await click(controls, "Онлайн-урок выше");
      await click(controls, "Скрыть Дневник");
    }
    if (role === "parent") await click(controls, "Скрыть Материалы");
  }
  await shot(p, "application-builder");
  await click(p, "Опубликовать");
  const slug = "algebra-anna";
  await fill(p, "Адрес сайта", slug);
  await p.getByText("Адрес доступен").waitFor();
  assert.equal(
    await p.getByRole("radio", { name: "Год" }).getAttribute("aria-checked"),
    "true",
  );
  assert.equal(await p.locator(".ed-offers button:disabled").count(), 2);
  await p.locator("[name=distribute]").check();
  await click(p, "К тестовой оплате");
  await p.getByText("Сценарий проверки", { exact: true }).click();
  await p.getByLabel("Имитировать отказ в оплате").check();
  await click(p, "Оплатить и опубликовать");
  await p.getByText(/Тестовый платёж отклонён/).waitFor();
  w = await account(p);
  assert.equal(w.active, false);
  assert.equal(w.published, null);
  assert.equal(w.draft.app.name, "Алгебра с Анной");
  assert.equal(w.orders.length, 0);
  await p.getByLabel("Имитировать отказ в оплате").uncheck();
  await click(p, "Вернуться без оплаты");
  await click(p, "К тестовой оплате");
  await shot(p, "checkout-ready");
  await click(p, "Оплатить и опубликовать");
  await p.getByText("Сайт опубликован", { exact: true }).waitFor();
  w = await account(p);
  assert.equal(w.orders.length, 1);
  assert.equal(w.orders[0].amountMinor, 4990000);
  const steps = await tx((d) =>
    d.rows("select step from studio_steps where teacher=$1", [w.teacher]),
  );
  assert.deepEqual(
    new Set(steps.map((r) => r.step)),
    new Set(["edited", "app", "preview", "pricing", "checkout", "declined"]),
  );
  const { id: student } = await account(p, "student", {
    name: "Миша Белов",
    contact: "synthetic@example.invalid",
  });
  const slot = (await account(p, "dashboard")).slots[10];
  const {
    ids: [lesson],
  } = await account(p, "create", {
    student,
    minutes: 60,
    count: 1,
    start: slot.start,
    meeting: "online",
  });
  const due = new Date(Date.parse(slot.start) + 3 * 86400000)
    .toISOString()
    .slice(0, 16);
  const titleTask = "Как найти корни уравнения";
  await account(p, "studyTask", {
    workspace: w.teacher,
    student,
    lesson,
    title: titleTask,
    body: "Решите уравнение x² − 5x + 6 = 0. Проверьте оба корня.",
    due,
  });
  const states = { teacher: await p.context().storageState() };
  for (const role of ["student", "parent"]) {
    const u = await owner();
    devices.push(u);
    const grant = await account(p, "grant", { student, role });
    await u.api("exchange", { token: grant.link.split("#")[1] });
    states[role] = await u.ctx.storageState();
  }
  await p.goto("/#pricing");
  assert.equal(
    await p
      .locator(".p-prices article[data-current=true]")
      .getAttribute("data-plan"),
    "full",
  );
  await radio(p, "Год");
  await p.locator('[data-plan="crm"] a.p-choose').click();
  await p
    .waitForURL("**/account?plan=crm&term=year#plans")
    .catch(() => p.waitForURL("**/account#plans"));
  await p.locator(".pay-bill").waitFor();
  assert.ok(
    (await p.locator(".pay-bill").innerText())
      .replace(/\s/g, "")
      .includes("29900₽"),
  );
  await click(p, "Вернуться без оплаты");
  assert.equal((await account(p)).plan, "full");
  await p.close();
  console.log(
    "Годовой тариф, отказ и повторная попытка из браузера, сумма и этапы воронки проверены.",
  );
  const starts = new Set();
  for (const [role, title] of Object.entries(headings)) {
    const page = (current = await open(390, states[role]));
    const path = "/cabinet/" + (role === "teacher" ? "crm" : "learn");
    const manifest = await (
      await page.request.get(path + "/manifest.webmanifest")
    ).json();
    assert.equal(manifest.name, "Алгебра с Анной · " + roleNames[role]);
    assert.equal(manifest.theme_color, "#6741c3");
    assert.equal(manifest.short_name, "Алгебра");
    assert.match(manifest.icons[0].src, /sigma\/6741c3/);
    starts.add(manifest.start_url);
    await page.goto(manifest.start_url);
    await page.locator("h1", { hasText: title }).waitFor();
    assert.equal(
      await page.locator(".pa-screen").getAttribute("data-layout"),
      "list",
    );
    for (const other of Object.values(headings))
      if (other !== title)
        assert.equal((await page.content()).includes(other), false);
    if (role === "student") {
      assert.equal(
        await page.locator(".pa-grid b").first().innerText(),
        "Мой видеокласс",
      );
      assert.equal(
        await page.locator(".pa-grid [href$='#history']").count(),
        0,
      );
      assert.equal(manifest.shortcuts[0].name, "Мой видеокласс");
    } else if (role === "parent")
      assert.equal(
        await page.locator(".pa-grid [href$='#materials']").count(),
        0,
      );
    assert.equal(
      await page.getByText("Нет ближайших занятий", { exact: true }).count(),
      0,
    );
    await shot(page, "pwa-" + role);
    await page.locator(".pa-grid [href$='#classroom']").click();
    await page.waitForURL(/#classroom$/);
    const join = page
      .getByRole("link", {
        name: role === "parent" ? "Наблюдать за уроком" : "Перейти в класс",
        exact: true,
      })
      .first();
    await join.waitFor();
    assert.equal(await join.getAttribute("href"), path + "/lesson/" + lesson);
    await page.goto(manifest.start_url);
    await page.locator(".pa-grid [href$='#homework']").click();
    await page.waitForURL(/#homework$/);
    await page.getByText("Домашние задания", { exact: true }).first().waitFor();
    await page.locator(".study-item", { hasText: titleTask }).first().waitFor();
    if (role === "parent") {
      await page.goto([...starts].find((u) => u.endsWith("-student")));
      await page
        .getByRole("heading", { name: "Приложение недоступно" })
        .waitFor();
    }
    await page.close();
  }
  assert.equal(starts.size, 3);
  assert.deepEqual(errors, []);
  console.log(
    "Три разных стартовых экрана, названия, значки, разделы, ярлыки и переходы PWA проверены.",
  );
} catch (e) {
  if (current && !current.isClosed())
    await current.screenshot({
      path: ".local/builder-qa/conversion-failure.png",
    });
  throw e;
} finally {
  for (const u of devices) await u.close();
  await browser.close();
  await pool.end();
}
