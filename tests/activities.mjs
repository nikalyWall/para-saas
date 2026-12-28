import assert from "node:assert/strict";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { pathToFileURL } from "node:url";
import { unzipSync, strFromU8 } from "fflate";
import { previewBrowser } from "./preview-browser.mjs";
import { base, owner, random } from "./api-helper.mjs";
import { block, makeSite } from "../lib/site.ts";
import {
  templateIds,
  trialFor,
  lessonTemplates,
  startFrom,
} from "../lib/site-presets.ts";
import { playTrial } from "./play-trial.mjs";

const browser = await previewBrowser(),
  teacher = await owner();
const dir = ".local/builder-qa";
const errors = [];
await mkdir(dir, { recursive: true });
const open = async (width = 390, storageState) => {
  const p = await browser.newPage({
    baseURL: base,
    storageState,
    reducedMotion: "reduce",
    locale: "ru-RU",
    viewport: { width, height: width < 768 ? 844 : 960 },
    hasTouch: width < 768,
    isMobile: width < 768,
  });
  p.setDefaultTimeout(10000);
  p.setDefaultNavigationTimeout(40000);
  p.on("pageerror", (e) => errors.push(e.message.slice(0, 240)));
  p.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text().slice(0, 240));
  });
  p.on("request", (r) => {
    if (r.url().startsWith("http") && new URL(r.url()).origin !== base)
      errors.push("Внешний запрос");
  });
  return p;
};
const click = (p, name) => p.getByRole("button", { name, exact: true }).click();
async function fit(p) {
  await p.evaluate(() => document.fonts.ready);
  assert.ok(
    await p.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
    p.url() + " · ширина",
  );
}
const shot = (p, name) => p.screenshot({ path: dir + "/" + name + ".png" });
let active;
try {
  let visitor = (active = await open());
  await visitor.goto("/examples");
  assert.equal(await visitor.locator(".tt-card").count(), templateIds.length);
  await fit(visitor);
  await shot(visitor, "template-phone");
  await click(visitor, "Языки");
  assert.deepEqual(
    await visitor
      .locator(".tt-card")
      .evaluateAll((nodes) => nodes.map((n) => n.dataset.template)),
    ["languages"],
  );
  await visitor.locator(".tt-info").tap();
  await visitor.waitForURL("**/examples/languages");
  await visitor.getByRole("link", { name: "Создать такой сайт" }).tap();
  await visitor.waitForURL("**/register?sample=languages");
  await visitor.getByText("Ваш макет · Иностранные языки").waitFor();
  let writes = 0;
  visitor.on("request", (r) => {
    if (r.method() !== "GET" && r.method() !== "HEAD") writes++;
  });
  const done = new Set();
  for (const key of templateIds) {
    const t = lessonTemplates[key];
    await visitor.goto("/examples/" + key);
    assert.equal(await visitor.locator(".t-hero h1").innerText(), t.title);
    assert.equal(await visitor.locator(".emotion-cat").count(), 0);
    assert.ok(
      await visitor
        .locator(".t-hero .t-art img")
        .evaluate((img) => img.complete && img.naturalWidth > 0),
    );
    await fit(visitor);
    await visitor.locator(".t-try").tap();
    const game = visitor.locator(".t-game").first();
    const isNew = !done.has(t.task);
    if (isNew) await shot(visitor, "activity-" + t.task);
    await playTrial(visitor, game, trialFor(key).game, {
      touch: true,
      errors: isNew,
    });
    done.add(t.task);
    await visitor.setViewportSize({ width: 320, height: 720 });
    await fit(visitor);
    await visitor.setViewportSize({ width: 390, height: 844 });
    console.log("Пройдено · " + key);
  }
  assert.equal(done.size, 5);
  assert.equal(writes, 0, "Игра не отправляет результаты на сервер");
  const older = await owner();
  try {
    const previous = await older.register("site");
    const site = {
      ...previous.draft,
      slug: "saved-" + random(),
      image: "happy",
      publicEmail: "teacher@example.invalid",
    };
    await older.publish(await older.store(previous, site));
    await visitor.goto("/t/" + site.slug);
    await visitor
      .locator('.t-hero .emotion-cat[data-mood="happy"] svg')
      .waitFor();
    assert.equal(await visitor.locator(".t-game,.t-try").count(), 0);
  } finally {
    await older.close();
  }
  await visitor.close();
  const initial = await teacher.register("site");
  const editor = (active = await open(1440, await teacher.ctx.storageState()));
  await editor.goto("/register?sample=chemistry");
  await editor.locator(".ed-example .t-game[data-game=pairs]").waitFor();
  await click(editor, "Шаблон на телефоне");
  await shot(editor, "template-phone-preview");
  await click(editor, "Закрыть");
  assert.deepEqual((await teacher.api("space")).draft, initial.draft);
  await click(editor, "Шаблоны");
  await click(editor, "Науки");
  await editor.locator('[data-template="chemistry"] .tt-info').click();
  await click(editor, "Применить шаблон");
  await editor.locator(".ed-canvas .t-try").click();
  const pick = editor.getByRole("combobox", {
    name: "Тип мини-игры",
    exact: true,
  });
  await pick.selectOption("route");
  await editor
    .getByRole("combobox", { name: "Сложность", exact: true })
    .selectOption("second");
  await pick.selectOption("quiz");
  await click(editor, "Добавить вопрос");
  const last = editor.locator(".ed-game-card").last();
  await last
    .getByLabel("Вопрос", { exact: true })
    .fill("Как обозначается кислород?");
  await last.getByLabel("Верный ответ", { exact: true }).fill("O");
  await last.getByLabel("Другой вариант 1").fill("N");
  await last.getByLabel("Другой вариант 2").fill("Au");
  await last
    .getByLabel("Подсказка и разбор")
    .fill("Название восходит к слову Oxygenium.");
  await click(editor, "Выше · Вопрос 4");
  await editor.locator(".ed-saved").filter({ hasText: "Сохранено" }).waitFor();
  await editor.reload();
  await editor.locator(".ed-canvas .t-try").click();
  const question = editor.locator(".ed-game-card").nth(2);
  assert.equal(
    await question.getByLabel("Вопрос", { exact: true }).inputValue(),
    "Как обозначается кислород?",
  );
  await click(editor, "Скрыть");
  assert.equal(await editor.locator(".ed-canvas .t-try").count(), 0);
  await click(editor, "Отменить");
  await editor.locator(".ed-canvas .t-try").waitFor();
  await click(editor, "Вставить блок после «Обложка»");
  await click(editor.locator(".ed-library"), "Мини-игра");
  assert.equal(await editor.locator(".ed-canvas .t-game").count(), 2);
  await editor.locator(".ed-saved").filter({ hasText: "Сохранено" }).waitFor();
  const state = await teacher.api("space");
  const customized = state.draft.blocks.find((b) => b.game?.kind === "quiz");
  assert.equal(customized.game.cards[2].back, "O");
  await shot(editor, "activity-editor");
  await editor.close();
  console.log(
    "Редактор · открытие по ссылке, отмена, свои вопросы, порядок, скрытие и добавление игры",
  );
  const site = startFrom(makeSite("Проверка заданий"), "school");
  site.slug = "demo-" + random();
  site.publicEmail = "trial@example.invalid";
  const keys = ["school", "coding", "languages", "chemistry", "russian"];
  const games = keys.map((key) => ({
    ...block("game", "game-" + key),
    ...trialFor(key),
  }));
  games[1].game.level = "second";
  const hidden = {
    ...block("game", "draft"),
    ...trialFor("history"),
    title: "НЕ ПУБЛИКОВАТЬ 523",
    visible: false,
  };
  site.blocks = [site.blocks[0], ...games, hidden, site.blocks.at(-1)];
  const draft = await teacher.store(state, site);
  await teacher.publish(draft);
  visitor = active = await open();
  await visitor.goto("/t/" + site.slug);
  await visitor.locator(".t-try").tap();
  assert.equal(await visitor.locator(".t-game").count(), 5);
  await playTrial(visitor, visitor.locator(".t-game").first(), games[0].game, {
    touch: true,
    errors: false,
  });
  assert.equal(await visitor.getByText(hidden.title).count(), 0);
  assert.equal(
    await visitor.locator(".t-contacts a").getAttribute("href"),
    "mailto:trial@example.invalid",
  );
  await visitor.close();
  const studio = (active = await open(1440, await teacher.ctx.storageState()));
  await studio.goto("/studio");
  await click(studio, "Мой сайт");
  await click(studio.locator("dialog"), "Экспорт и импорт");
  const [download] = await Promise.all([
    studio.waitForEvent("download"),
    click(studio, "Скачать сайт в ZIP"),
  ]);
  const files = unzipSync(await readFile(await download.path()));
  assert.ok(files["game.js"] && files["photos.txt"] && files["site.css"]);
  const html = strFromU8(files["index.html"]);
  assert.equal(html.includes(hidden.title), false);
  assert.ok(html.includes("./game.js") && html.includes("data:image/svg+xml,"));
  const out = resolve(dir, "trial-export");
  for (const [name, data] of Object.entries(files)) {
    assert.match(name, /^(media\/)?[a-z0-9._-]+$/);
    const path = resolve(out, name);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, data);
  }
  await studio.close();
  const offline = (active = await open(1170));
  await offline.context().setOffline(true);
  await offline.goto(pathToFileURL(resolve(out, "index.html")).href);
  await fit(offline);
  for (const [i, item] of games.entries()) {
    await playTrial(offline, offline.locator(".t-game").nth(i), item.game, {
      errors: true,
      offline: true,
      follow: i === 0,
    });
  }
  await offline.close();
  assert.deepEqual(errors, []);
  console.log(
    "Публикация на тарифе сайта и автономный ZIP · пройдены все 5 механик без сети, входа и оплаты учеником",
  );
} catch (err) {
  if (active && !active.isClosed())
    await shot(active, "activity-failure").catch(() => {});
  console.log(errors.slice(0, 3));
  throw err;
} finally {
  await teacher.close();
  await browser.close();
}
