import { chromium } from "playwright";
import { base, owner, random } from "./api-helper.mjs";
import { legalEdition, documentTitles } from "../lib/legal.ts";
import { tx, pool } from "../lib/db.ts";
import assert from "node:assert/strict";

const events = (id) =>
  tx((d) =>
    d.rows(
      "select document,edition,action,revision,lesson,recorded_at from demo_confirmations where teacher=$1 order by id",
      [id],
    ),
  );
const browser = await chromium.launch({ channel: "chrome" });
async function account(page, action = "space") {
  const res = await page.request.post("/api", {
    headers: { origin: base },
    data: { action },
  });
  assert.equal(res.status(), 200, action);
  return res.json();
}
const errors = [];
async function scan(page) {
  await page.evaluate(() => document.fonts.ready);
  assert.ok(
    await page.evaluate(
      () =>
        Math.max(
          document.body.scrollWidth,
          document.documentElement.scrollWidth,
        ) <=
        innerWidth + 1,
    ),
    page.url(),
  );
}
async function path(plan, width) {
  const page = await browser.newPage({
    baseURL: base,
    hasTouch: width < 768,
    isMobile: width < 768,
    viewport: { width, height: width < 768 ? 844 : 920 },
    locale: "ru-RU",
    reducedMotion: plan === "full" ? "no-preference" : "reduce",
  });
  page.setDefaultTimeout(6800);
  page.on("pageerror", (e) => errors.push(e.message));
  page.context().on("request", (req) => {
    if (/^https?:/.test(req.url()) && new URL(req.url()).origin !== base)
      errors.push("Запрос за пределы демо " + req.url().slice(0, 80));
  });
  const email = random() + "@example.invalid",
    password = random();
  const btn = (name) => page.getByRole("button", { name, exact: true });
  const login = async () => {
    await page.getByLabel("Электронная почта", { exact: true }).fill(email);
    await page.getByLabel("Пароль", { exact: true }).fill(password);
    await btn("Войти").click();
  };
  try {
    let name = "Мария Тестова";
    if (plan === "site") {
      await page.goto("/studio");
      await page.waitForURL("**/register");
      assert.equal(await page.locator(".ed-shell").count(), 0);
      await page.locator(".w-logo").click();
      await page.locator(".para-create").click();
      await page.waitForURL("**/register");
    } else {
      if (plan === "full") {
        await page.goto("/#demo");
        await page.locator(".para-dialog .para-demo-start").click();
        await page.waitForURL("**/register");
        await page.goto("/#pricing");
      } else {
        await page.goto("/");
        await btn("Меню").click();
        await page
          .locator("#nav-mobile")
          .getByRole("link", { name: "Тарифы" })
          .click();
      }
      await page.waitForURL("**/#pricing");
      const offer = page.locator(".p-choose").nth(plan === "full" ? 2 : 1);
      assert.equal(await offer.getAttribute("href"), "/register?plan=" + plan);
      await offer.click();
      await page.waitForURL("**/register?plan=" + plan);
    }
    await scan(page);
    assert.equal(await page.getByLabel("Тариф", { exact: true }).count(), 0);
    await page.getByLabel("Ваше имя", { exact: true }).fill(name);
    await page.locator("[name=email]").fill(email);
    await page.locator("[name=password]").fill(password);
    const t = page.locator("[name=terms]"),
      c = page.locator("[name=processing]");
    assert.equal(await t.isChecked(), false);
    assert.equal(await c.isChecked(), false);
    if (plan === "crm") {
      for (const key of ["terms", "registration", "privacy"]) {
        const [tab] = await Promise.all([
          page.waitForEvent("popup"),
          page.locator('a[href="/legal/' + key + '"]').click(),
        ]);
        await tab
          .getByRole("heading", { level: 1, name: documentTitles[key] })
          .waitFor();
        await scan(tab);
        assert.equal(
          await tab.locator("article").getAttribute("data-edition"),
          legalEdition,
        );
        assert.equal(await t.isChecked(), false);
        assert.equal(await c.isChecked(), false);
        await tab.screenshot({ path: ".local/doc-" + key + ".png" });
        await tab.close();
      }
      assert.equal(await page.locator("[name=email]").inputValue(), email);
      await scan(page);
    }
    await btn("Зарегистрироваться").click();
    assert.equal(await t.evaluate((el) => el.validity.valueMissing), true);
    await t.check();
    await btn("Зарегистрироваться").click();
    assert.equal(await c.evaluate((el) => el.validity.valueMissing), true);
    await c.check();
    await btn("Зарегистрироваться").click();
    await page.waitForURL("**/studio");
    const w = await account(page);
    assert.equal(w.plan, plan);
    assert.equal(w.draft.name, name);
    assert.equal(w.active, false);
    assert.equal(w.published, null);
    assert.equal(w.orders.length, 0);
    const log = await events(w.teacher);
    assert.deepEqual(
      log.map((r) => r.document),
      ["terms", "registration"],
    );
    assert.ok(
      log.every(
        (row) =>
          row.edition === legalEdition && row.recorded_at instanceof Date,
      ),
    );
    await page.goto("/");
    const accountLink = page.locator(".para-create");
    assert.equal(await accountLink.innerText(), "Мой сайт");
    assert.equal(await accountLink.getAttribute("href"), "/studio");
    await accountLink.click();
    await page.waitForURL("**/studio");
    await account(page, "logout");
    if (plan === "crm") {
      await page.goto("/");
      await btn("Меню").click();
      await page
        .locator("#nav-mobile")
        .getByRole("link", { name: "Войти" })
        .click();
      await page.waitForURL("**/login");
      await login();
      await page.waitForURL("**/studio");
      assert.equal((await account(page)).teacher, w.teacher);
    } else if (plan === "full") {
      await page.goto("/register?plan=site");
      await page.getByRole("link", { name: /Уже есть аккаунт/ }).click();
      await page.waitForURL("**/login");
      await login();
      await page.waitForURL("**/studio");
      assert.equal((await account(page)).plan, "full");
      assert.equal((await account(page)).active, false);
      await page.goto("/#pricing");
      await page.locator(".p-choose").first().click();
      await page.waitForURL(/studio\?tab=publish&plan=site/);
      assert.equal((await account(page)).plan, "full");
      assert.equal((await account(page)).orders.length, 0);
    }
    console.log(
      "Лендинг, выбор, согласия, конструктор и повторный вход",
      plan,
      width,
    );
  } catch (e) {
    await page.screenshot({ path: ".local/path-error-" + plan + ".png" });
    throw e;
  } finally {
    await page.close();
  }
}

async function checks() {
  const a = await owner();
  const flags = {
    terms: true,
    processing: true,
    edition: legalEdition,
    name: "Демо Пара",
    email: a.email,
    password: a.password,
    plan: "crm",
  };
  try {
    for (const [key, value, code] of [
      ["terms", false, 400],
      ["processing", undefined, 400],
      ["processing", "true", 400],
      ["edition", "old", 409],
    ]) {
      await a.api("register", { ...flags, [key]: value }, code);
    }
    await a.api("space", {}, 401);
    let w = await a.register("crm");
    const slug = random();
    w = await a.store(w, { ...w.draft, slug, booking: true });
    await a.api(
      "publish",
      { revision: w.revision, edition: legalEdition },
      400,
    );
    await a.api(
      "publish",
      { revision: w.revision, distribute: true, edition: "old" },
      409,
    );
    await a.access("/t/" + slug, 404);
    w = await a.publish(w);
    const available = await a.api("availability", { slug });
    const input = {
      slug,
      version: available.version,
      meeting: available.options[0],
      start: available.starts[0],
      name: "Учебная заявка",
      contact: "demo@example.invalid",
      edition: legalEdition,
    };
    await a.api("book", input, 400);
    await a.api("book", { ...input, agree: true, edition: "old" }, 409);
    assert.equal((await a.api("dashboard")).lessons.length, 0);
    await a.api("book", { ...input, agree: true });
    await a.api("unpublish", { revision: w.revision });
    await a.access("/t/" + slug, 404);
    const recorded = await events(w.teacher);
    assert.deepEqual(
      recorded.map((r) => [r.document, r.action]),
      [
        ["terms", "accepted"],
        ["registration", "accepted"],
        ["publication", "accepted"],
        ["booking", "accepted"],
        ["publication", "withdrawn"],
      ],
    );
    assert.ok(recorded[3].lesson);
    assert.equal(recorded[2].revision, recorded[4].revision);
    assert.ok(recorded.every((x) => x.edition === legalEdition));
    await a.access("/legal/example", 404);
    for (const key of Object.keys(documentTitles))
      await a.access("/legal/" + key);
    console.log(
      "Незаполненные галочки и старая редакция отклонены. Подтверждения, запись и снятие с публикации сохранены.",
    );
  } finally {
    await a.close();
  }
}
try {
  await checks();
  for (const [id, width] of [
    ["crm", 390],
    ["site", 320],
    ["full", 1366],
  ])
    await path(id, width);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await pool.end();
}
