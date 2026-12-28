import assert from "node:assert/strict";
import { classContext, click, field } from "./study-helper.mjs";
const ctx = await classContext();
const { tutor, child, parent, other, page, shot } = ctx;
const remote = async (p, n) =>
  p.waitForFunction(
    (count) => {
      const videos = Array.from(
        document.querySelectorAll("video[data-self=false]"),
      );
      return (
        videos.length === count &&
        videos.every(
          (v) =>
            v.videoWidth > 0 &&
            v.currentTime > 0 &&
            v.srcObject
              ?.getAudioTracks()
              .some((t) => t.readyState === "live") &&
            v.srcObject?.getVideoTracks().some((t) => t.readyState === "live"),
        )
      );
    },
    n,
    { timeout: 23000 },
  );
try {
  const { student, lesson, pupil, workspace } = await ctx.start();
  await other.api("roomInfo", { lesson }, 404, "family");
  const info = await child.api("roomInfo", { lesson }, 200, "family");
  assert.equal(info.role, "student");
  assert.equal(info.parentPlan, false);
  await child.api(
    "roomJoin",
    { workspace: pupil.workspace, lesson, media: false },
    409,
    "family",
  );
  await tutor.subscribe("full");
  const observed = await ctx.invite("parent", parent, student);
  const a = await page(tutor),
    b = await page(child, 390),
    c = await page(parent, 920);
  await c.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => {
      throw new Error("Запрос устройств у наблюдателя");
    };
  });
  await a.goto("/cabinet/crm");
  await click(a.locator(".studio-tabs"), "Класс");
  await a.locator(".classroom-link").first().click();
  await a.getByText("Начать видеоурок", { exact: true }).first().waitFor();
  assert.equal(new URL(a.url()).pathname, "/cabinet/crm/lesson/" + lesson);
  const roomHeaders = await tutor.access("/cabinet/crm/lesson/" + lesson);
  assert.match(
    roomHeaders.headers()["permissions-policy"],
    /camera=\(self\), microphone=\(self\)/,
  );
  assert.match(
    (await tutor.access("/cabinet/crm")).headers()["permissions-policy"],
    /camera=\(\), microphone=\(\)/,
  );
  await shot(a, "room-join");
  await b.goto("/cabinet/learn");
  await b.getByRole("link", { name: "Перейти в класс" }).click();
  await b.getByText("Ждём начала урока").waitFor();
  assert.equal(new URL(b.url()).pathname, "/cabinet/learn/lesson/" + lesson);
  await click(a, "Начать видеоурок");
  await a.locator(".class-sheet").waitFor();
  await click(b, "Войти с видео");
  await c.goto("/cabinet/learn");
  await c.getByRole("link", { name: "Наблюдать за уроком" }).click();
  await click(c, "Наблюдать за уроком");
  await a.getByText("Родитель наблюдает за уроком").waitFor();
  await b.getByText("Родитель наблюдает за уроком").waitFor();
  assert.equal(await c.locator("[data-self=true]").count(), 0);
  assert.equal(await c.getByRole("button", { name: "Карандаш" }).count(), 0);
  await Promise.all([remote(a, 1), remote(b, 1), remote(c, 2)]);
  console.log(
    "Три профиля одновременно. Репетитор и ученик получают по одному потоку, родитель видит и слышит обоих без запроса устройств.",
  );
  await click(a, "Выключить микрофон");
  assert.equal(
    await a
      .locator("video[data-self=true]")
      .evaluate((v) => v.srcObject.getAudioTracks()[0].enabled),
    false,
  );
  await click(a, "Включить микрофон");
  await click(b, "Выключить камеру");
  await click(b, "Включить камеру");
  await click(a, "Текст");
  await a.locator(".class-sheet").click({ position: { x: 161, y: 117 } });
  await field(
    a.locator("dialog"),
    "Текст",
    "Je voudrais apprendre le français.",
  );
  await click(a, "Добавить на доску");
  await b
    .locator(".class-sheet text")
    .getByText("Je voudrais", { exact: false })
    .or(b.locator(".class-sheet text"))
    .first()
    .waitFor();
  await click(b, "Синий");
  const box = await b.locator(".class-sheet").boundingBox();
  await b.mouse.move(box.x + 73, box.y + 94);
  await b.mouse.down();
  await b.mouse.move(box.x + 191, box.y + 101, { steps: 10 });
  await b.mouse.up();
  await c.locator(".class-sheet [data-author=student]").waitFor();
  await a.locator(".class-sheet [data-author=student]").waitFor();
  await click(a, "Прямоугольник");
  const area = await a.locator(".class-sheet").boundingBox();
  await a.mouse.move(area.x + 141, area.y + 85);
  await a.mouse.down();
  await a.mouse.move(area.x + area.width * 0.84, area.y + 145, { steps: 8 });
  await a.mouse.up();
  await c.locator(".class-sheet [data-author=teacher] rect").waitFor();
  await ctx.verify();
  for (const [p, label] of [
    [a, "teacher"],
    [b, "student"],
    [c, "parent"],
  ])
    await shot(p, "room-" + label);
  await click(b, "Увеличить доску");
  await click(b, "Крупнее");
  await click(b, "Крупнее");
  const viewport = b.locator(".class-sheet");
  assert.equal(await viewport.getAttribute("viewBox"), "300 0 600 720");
  assert.equal(
    await a.locator(".class-sheet").getAttribute("viewBox"),
    "0 0 1200 720",
  );
  const paper = await viewport.boundingBox();
  assert.ok(paper.width > 280 && paper.height > 330);
  await b.mouse.move(paper.x + paper.width / 3, paper.y + 32);
  await b.mouse.down();
  await b.mouse.move(paper.x + paper.width - 10, paper.y + paper.height - 7, {
    steps: 10,
  });
  await b.mouse.up();
  await b.waitForFunction(
    () =>
      document.querySelector(".class-sheet").getAttribute("viewBox") ===
      "0 0 600 720",
  );
  await shot(b, "room-zoom");
  await click(b, "Свернуть доску");
  assert.equal(await viewport.getAttribute("viewBox"), "0 0 1200 720");
  await click(c, "Увеличить доску");
  await click(c, "Крупнее");
  assert.equal(await c.getByRole("button", { name: "Карандаш" }).count(), 0);
  await click(c, "Свернуть доску");
  const [download] = await Promise.all([
    a.waitForEvent("download"),
    click(a, "Скачать доску"),
  ]);
  assert.equal(await download.failure(), null);
  await click(b, "Отменить мою запись");
  await c
    .locator(".class-sheet [data-author=student]")
    .waitFor({ state: "detached" });
  await click(a, "Очистить доску");
  await click(a, "Очистить у всех");
  await c
    .locator(".class-sheet [data-mark]")
    .first()
    .waitFor({ state: "detached" });
  console.log(
    "Доска передала текст, фигуры и линии между профилями. Проверены отмена, PNG и очистка.",
  );
  await parent.api(
    "roomJoin",
    { workspace: observed.workspace, lesson, media: true },
    403,
    "family",
  );
  const viewer = await parent.api(
    "roomJoin",
    { workspace: observed.workspace, lesson, media: false },
    200,
    "family",
  );
  for (const action of ["roomBoard", "roomEnd"])
    await parent.api(
      action,
      {
        workspace: observed.workspace,
        lesson,
        device: viewer.device,
        op: "clear",
        confirm: true,
      },
      403,
      "family",
    );
  await tutor.api("revoke", { student, role: "parent" });
  await parent.api("roomInfo", { lesson }, 401, "family");
  await a
    .getByText("Родитель наблюдает за уроком")
    .waitFor({ state: "hidden" });
  await ctx.invite("parent", parent, student);
  await tutor.subscribe("crm");
  await parent.api("portal", {}, 401, "family");
  assert.equal(
    (await child.api("roomInfo", { lesson }, 200, "family")).parentPlan,
    false,
  );
  const note = "Je voudrais une tasse de thé, s’il vous plaît.";
  await click(a, "Текст");
  await a
    .locator(".class-sheet")
    .click({ position: { x: area.width - 22, y: 122 } });
  await field(a.locator("dialog"), "Текст", note);
  await click(a, "Добавить на доску");
  await b.locator(".class-sheet text").waitFor();
  assert.ok(
    await b
      .locator(".class-sheet text")
      .evaluate((el) => el.getBBox().x + el.getBBox().width <= 1200),
  );
  await tutor.api("roomArchive", { lesson }, 409);
  await click(a, "Выйти");
  await click(a, "Завершить для всех");
  await a.waitForURL("**/cabinet/crm");
  await b.getByText("Урок завершён репетитором").waitFor();
  assert.equal(
    (await tutor.api("roomInfo", { workspace, lesson })).opened,
    null,
  );
  const archive = await child.api("roomArchive", { lesson }, 200, "family");
  assert.equal(archive.marks.length, 1);
  assert.equal(archive.marks[0].shape.label, note);
  await other.api("roomArchive", { lesson }, 404, "family");
  await parent.api("roomArchive", { lesson }, 401, "family");
  await tutor.subscribe("full");
  await ctx.invite("parent", parent, student);
  const spectator = await page(parent, 390);
  for (const [view, cabinet] of [
    [a, "crm"],
    [b, "learn"],
    [spectator, "learn"],
  ]) {
    await view.goto("/cabinet/" + cabinet + "#materials");
    await view.locator("a.study-item[href*='/board/']").first().click();
    await view.locator(".board-archive .class-sheet text").waitFor();
    assert.equal(
      await view
        .locator(
          "video,.board-tools [aria-label='Карандаш'],[aria-label='Очистить доску']",
        )
        .count(),
      0,
    );
    assert.equal(
      await view.getByRole("button", { name: "Скачать доску" }).count(),
      Number(view !== spectator),
    );
  }
  await shot(a, "lesson-archive");
  console.log(
    "Архив в материалах открывается участникам урока без камеры. Очищенные записи и доски другого ученика скрыты.",
  );
  // Re-open this planned lesson without camera access and check both
  // participants can work even if a clear races a drawing acknowledgement.
  await a.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException("Недоступно", "NotAllowedError");
    };
  });
  await a.goto("/cabinet/crm/lesson/" + lesson);
  await click(a, "Начать видеоурок");
  await a.getByText(/Проверьте доступ к камере и микрофону/).waitFor();
  await click(a, "Без камеры и микрофона");
  await a.locator(".class-sheet text").first().waitFor();
  await b.goto("/cabinet/learn/lesson/" + lesson);
  await click(b, "Без камеры и микрофона");
  await b.locator(".class-sheet text").first().waitFor();
  for (const view of [a, b])
    assert.equal(await view.locator("video").count(), 0);
  // Add a second line without media. Both peers should get the archived
  // line and the new one in the same order.
  await click(a, "Синий");
  await click(a, "Текст");
  await a.locator(".class-sheet").click({ position: { x: 90, y: 85 } });
  await field(
    a.locator("dialog"),
    "Текст",
    "Au café · Как вежливо сделать заказ?",
  );
  await click(a, "Добавить на доску");
  await b.locator(".class-sheet text").nth(1).waitFor();
  await shot(a, "room-board");

  await b.evaluate(() => {
    const send = window.fetch.bind(window);
    const hold = new Promise((resolve) => {
      window.releaseSync = resolve;
    });
    window.fetch = async (...args) => {
      if (
        args[0] === "/api" &&
        JSON.parse(args[1].body).action === "roomSync"
      ) {
        window.fetch = send;
        window.pausedSync = true;
        await hold;
      }
      return send(...args);
    };
  });
  try {
    await b.waitForFunction(() => window.pausedSync);
    await b.locator(".class-sheet").click({ position: { x: 100, y: 85 } });
    await a.locator(".class-sheet [data-author=student]").waitFor();
    await click(a, "Очистить доску");
    await click(a, "Очистить у всех");
    await a
      .locator(".class-sheet [data-mark]")
      .first()
      .waitFor({ state: "detached" });
  } finally {
    await b.evaluate(() => window.releaseSync());
  }
  await b
    .locator(".class-sheet [data-mark]")
    .first()
    .waitFor({ state: "detached" });
  await b.getByText("Сохраняем…", { exact: true }).waitFor({ state: "hidden" });
  await click(a, "Выйти");
  await click(a, "Завершить для всех");
  await a.waitForURL("**/cabinet/crm");
  await b.getByText("Урок завершён репетитором").waitFor();
  console.log(
    "При запрете камеры можно продолжить урок на доске. Очистка до синхронизации убирает и локальный штрих.",
  );
  await ctx.verify();
  console.log(
    "Отзыв родительского доступа, переход на средний тариф, завершение урока для всех и отсутствие прав на чужой урок проверены.",
  );
} catch (e) {
  for (const [index, p] of ctx.pages.entries()) {
    await shot(p, "room-error-" + index).catch(() => {});
    console.log(
      index,
      (
        await p
          .locator("body")
          .innerText()
          .catch(() => "")
      ).slice(0, 480),
    );
  }
  console.log(ctx.errors);
  throw e;
} finally {
  await ctx.close();
}
