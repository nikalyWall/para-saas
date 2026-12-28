import assert from "node:assert/strict";
import { checkText } from "./legibility.mjs";
import { classContext, click, field } from "./study-helper.mjs";
const ctx = await classContext();
const { tutor, child, parent, other, page, shot } = ctx;
const dialog = (p) => p.locator("dialog[open]");
const find = (p, title) => p.locator(".study-item", { hasText: title }).first();
async function photo(p, path = "public/studio/blue.webp") {
  await dialog(p).getByLabel("Прикрепить фото").setInputFiles(path);
  await dialog(p).getByRole("button", { name: "Убрать фото 1" }).waitFor();
}
const fam = (who) => who.api("portal", {}, 200, "family");
try {
  const { student, workspace, pupil, second, lesson } = await ctx.start();
  const a = await page(tutor),
    b = await page(child, 390);
  const title = "Французский · встреча в кафе";
  for (const width of [375, 1340]) {
    await a.setViewportSize({ width, height: 900 });
    await a.goto("/cabinet/crm#week");
    await checkText(a.locator(".plan-view button"));
    await a.goto("/cabinet/crm#ledger");
    await checkText(a.locator(".ledger-expand"));
    await checkText(a.locator(".totals b, .totals small"));
    await checkText(a.locator("button.tr span"));
    await a.goto("/cabinet/crm#settings");
    await checkText(a.locator(".crm-options p"));
    await ctx.verify();
  }
  console.log(
    "Контраст подписей расписания, строк табеля, итогов и настроек проверен на компьютере и телефоне.",
  );
  await a.goto("/cabinet/crm#classroom");
  await a.locator(".study-nav").getByText("Материалы").click();
  await click(a, "Добавить материал");
  await field(dialog(a), "Название", "Фразы для диалога");
  await field(
    dialog(a),
    "Текст материала",
    "Два способа вежливо задать вопрос.",
  );
  await field(dialog(a), "Ссылка", "https://example.org/dialogue");
  await photo(a);
  await click(dialog(a), "Сохранить материал");
  await find(a, "Фразы для диалога").waitFor();
  const material = (await tutor.api("dashboard")).study.materials[0];
  const path = "/study-photo/" + material.photos[0];
  await tutor.access(path);
  await child.access(path + "?as=family", 404);
  assert.equal((await fam(child)).study.materials.length, 0);
  await find(a, "Фразы для диалога").click();
  await click(
    dialog(a).locator(".study-access", { hasText: "Андрей" }),
    "Открыть доступ",
  );
  await dialog(a).getByText("Закрыть доступ").waitFor();
  await child.access(path + "?as=family");
  await other.access(path + "?as=family", 404);
  await click(dialog(a), "Закрыть доступ");
  await dialog(a).getByText("Закрыть доступ").waitFor({ state: "detached" });
  await child.access(path + "?as=family", 404);
  await click(dialog(a), "К материалам");
  console.log(
    "Приватная библиотека, выдача и отзыв доступа, ссылки и фотографии проверены.",
  );
  await a.locator(".study-nav").getByText("Задания").click();
  await tutor.api(
    "studyTask",
    { workspace, student, title, body: "Пример", due: "2002-10-10T12:00" },
    400,
  );
  await tutor.api(
    "studyMaterial",
    { workspace, title, link: "http://example.org" },
    400,
  );
  await click(a, "Задать работу");
  await dialog(a).locator("select[name=student]").selectOption(student);
  await field(dialog(a), "Название", title);
  await field(
    dialog(a),
    "Условие задания",
    "Напишите две фразы по-французски и запишите в тетрадь.",
  );
  await dialog(a).locator("select[name=material]").selectOption(material.id);
  await dialog(a).locator("select[name=lesson]").selectOption(lesson);
  await click(dialog(a), "Отправить задание");
  await find(a, title).waitFor();
  const task = (await fam(child)).study.tasks[0];
  assert.equal(task.title, title);
  assert.equal(task.lesson, lesson);
  assert.equal(task.material, material.id);
  assert.equal(task.student, undefined);
  assert.ok(Date.parse(task.due_at) > Date.now());
  assert.equal((await fam(other)).study.tasks.length, 0);
  await other.api(
    "studySubmit",
    { id: task.id, version: 1, body: "Тест", workspace: second.workspace },
    404,
    "family",
  );
  await child.api(
    "studyReview",
    {
      id: task.id,
      version: 1,
      body: "Тест",
      outcome: "accepted",
      workspace: pupil.workspace,
    },
    403,
    "family",
  );
  await b.goto("/cabinet/learn#homework");
  await find(b, title).click();
  await dialog(b).getByText("Фразы для диалога").waitFor();
  await field(dialog(b), "Мой ответ", "Je veux un café.");
  await photo(b, "public/studio/clay.webp");
  await shot(b, "study-answer");
  await click(dialog(b), "Сдать работу");
  await find(b, title).getByText("На проверке").waitFor();
  const first = (await fam(child)).study.tasks[0].turns[0];
  const answer = "/study-photo/" + first.photos[0];
  await tutor.access(answer);
  await other.access(answer + "?as=family", 404);
  const photoResponse = await child.access(answer + "?as=family");
  assert.match(photoResponse.headers()["cache-control"], /private, no-store/);
  await child.api(
    "studySubmit",
    { id: task.id, version: 1, workspace: pupil.workspace, body: "Повтор" },
    409,
    "family",
  );
  await tutor.api(
    "studyReview",
    { workspace, id: task.id, version: 2, outcome: "revision", body: "" },
    400,
  );
  await a.reload();
  await find(a, title).click();
  await dialog(a).getByText("Je veux un café.").waitFor();
  await field(
    dialog(a),
    "Комментарий ученику",
    "Для вежливой просьбы подойдёт условное наклонение.",
  );
  await shot(a, "study-review");
  await click(dialog(a), "На доработку");
  await find(a, title).getByText("На доработке").waitFor();
  await b.reload();
  await find(b, title).click();
  await dialog(b)
    .getByText("Для вежливой просьбы подойдёт условное наклонение.")
    .waitFor();
  await field(dialog(b), "Мой ответ", "Je voudrais un café, s’il vous plaît.");
  await click(dialog(b), "Сдать повторно");
  await find(b, title).getByText("На проверке").waitFor();
  await a.reload();
  await find(a, title).click();
  await field(
    dialog(a),
    "Комментарий ученику",
    "Теперь просьба звучит вежливо.",
  );
  await click(dialog(a), "Принять работу");
  await a.getByText("Работа принята", { exact: true }).waitFor();
  await click(a, "Принятые · 1");
  await find(a, title).waitFor();
  await shot(a, "study-accepted");
  const current = (await fam(child)).study.tasks[0];
  assert.equal(current.status, "accepted");
  assert.deepEqual(
    current.turns.map((t) => t.outcome),
    ["submitted", "revision", "submitted", "accepted"],
  );
  await child.api(
    "studySubmit",
    { id: task.id, version: 5, workspace: pupil.workspace, body: "Тест" },
    409,
    "family",
  );
  console.log(
    "Тариф 2 990 ₽. Полный цикл задания, срок, повторная сдача, комментарии и защита версии проверены.",
  );
  await tutor.subscribe("full");
  const observed = await ctx.invite("parent", parent, student);
  assert.equal(observed.study.tasks[0].turns.length, 4);
  assert.equal(observed.study.materials[0].shared, undefined);
  await parent.access(answer + "?as=family");
  await parent.api(
    "studySubmit",
    { id: task.id, version: 5, workspace: observed.workspace, body: "Тест" },
    403,
    "family",
  );
  const c = await page(parent, 375);
  await c.goto("/cabinet/learn#homework");
  await click(c, "Принятые · 1");
  await find(c, title).click();
  await dialog(c).getByText("Теперь просьба звучит вежливо.").waitFor();
  assert.equal(await dialog(c).locator("textarea").count(), 0);
  await dialog(c)
    .getByText("Теперь просьба звучит вежливо.")
    .scrollIntoViewIfNeeded();
  await shot(c, "study-parent");
  await ctx.verify();
  await tutor.api("revoke", { role: "parent", student });
  await parent.access(answer + "?as=family", 404);
  console.log(
    "Тариф 4 990 ₽. Родитель видит историю и фото своего ребёнка, не может сдать работу и теряет доступ к фото после отзыва приглашения.",
  );
} catch (e) {
  for (const [i, p] of ctx.pages.entries()) {
    await shot(p, "study-error-" + i).catch(() => {});
    console.log(
      i,
      (
        await p
          .locator("body")
          .innerText()
          .catch(() => "")
      ).slice(-720),
    );
  }
  console.log(ctx.errors);
  throw e;
} finally {
  await ctx.close();
}
