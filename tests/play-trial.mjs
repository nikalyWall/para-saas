// The same input sequence exercises a server-rendered sample, a published page and the offline export.
import assert from "node:assert/strict";
import { directions, equation, maze, partsOf } from "../lib/activities.ts";

export async function playTrial(
  p,
  area,
  game,
  { touch = false, errors = true, offline = false, follow = true } = {},
) {
  const hit = async (element) => (touch ? element.tap() : element.click());
  const button = (label) =>
    area.getByRole("button", { name: label, exact: true });
  const tap = (label) => hit(button(label));
  const wait = (value) =>
    area.locator('.g-status p[data-correct="' + value + '"]').waitFor();
  const level = game.level === "second";
  const count = game.kind === "pairs" ? 1 : game.cards.length || 3;
  await area.waitFor();
  assert.equal(await area.getAttribute("data-game"), game.kind);
  assert.equal(await area.getAttribute("data-finish"), "false");
  for (let round = 0; round < count; round++) {
    const fail = errors && round === 0;
    if (fail) {
      await tap("Подсказка");
      await area.locator(".g-tip").waitFor();
      await tap("Скрыть подсказку");
    }
    if (game.kind === "balance") {
      const { solution } = equation(round, level, 0);
      if (fail) {
        await tap("Проверить");
        await wait(false);
      }
      if (touch) {
        for (let i = 1; i < solution; i++) await tap("Увеличить x");
      } else {
        const slider = area.getByRole("slider");
        await slider.press("Home");
        for (let i = 0; i < solution; i++) await slider.press("ArrowRight");
      }
      await area.locator('.g-scale[data-level="true"]').waitFor();
      await tap("Проверить");
    }
    if (game.kind === "quiz") {
      const row = game.cards[round];
      const choice = (text) =>
        area.locator(".g-options").getByText(text, { exact: true });
      if (fail) {
        await hit(choice(row.other[0]));
        await wait(false);
      }
      await hit(choice(row.back));
      if (row.hint)
        await area
          .locator(".g-status")
          .getByText(row.hint, { exact: true })
          .waitFor();
    }
    if (game.kind === "phrase") {
      const parts = partsOf(game.cards[round].back);
      const answer = async (words) => {
        for (const word of words)
          await hit(
            area
              .locator(".g-words")
              .getByRole("button", { name: word, exact: true, disabled: false })
              .first(),
          );
      };
      if (fail) {
        await answer([...parts.slice(1), parts[0]]);
        await tap("Проверить");
        await wait(false);
        if (await button("Очистить ответ").isEnabled())
          await tap("Очистить ответ");
      }
      await answer(parts);
      await tap("Проверить");
    }
    if (game.kind === "route") {
      const m = maze(round, level, 0);
      const add = (i) => tap("Шаг " + directions[i].label.toLowerCase());
      if (fail) {
        const blocked = directions.findIndex(
          (_, i) => m.step(m.start, i) === -1,
        );
        await add(blocked);
        await tap("Запустить");
        await wait(false);
        await tap("Отменить шаг");
      }
      for (const step of m.shortest) await add(step);
      await tap("Запустить");
      await wait(true);
      await area.locator('[data-cell="F"][data-at=true]').waitFor();
    }
    if (game.kind === "pairs") {
      const left = area.locator(".g-pairs>div").first(),
        right = area.locator(".g-pairs>div").last();
      const cell = (col, text) =>
        col.getByRole("button", { name: text, exact: true });
      for (const [i, row] of game.cards.entries()) {
        await hit(cell(left, row.front));
        if (!i && fail) {
          await hit(cell(right, game.cards[1].back));
          await wait(false);
        }
        await hit(cell(right, row.back));
      }
      assert.equal(
        await area.locator(".g-pairs button:disabled").count(),
        game.cards.length * 2,
      );
    }
    await wait(true);
    await tap(round + 1 === count ? "Мой результат" : "Дальше");
  }
  await area.locator(".g-done").waitFor();
  assert.equal(await area.getAttribute("data-finish"), "true");
  if (errors)
    assert.match(
      await area.locator(".g-done p").innerText(),
      /Ошибок · 1\s+Подсказок · 1/,
    );
  else
    assert.match(await area.locator(".g-done").innerText(), /С первого раза/);
  if (follow) {
    const finish = area.getByRole(offline ? "link" : "button", {
      name: "Обсудить занятие",
      exact: true,
    });
    await hit(finish);
    await p.waitForFunction(() => {
      const r = document.querySelector(".t-end").getBoundingClientRect();
      return r.top < innerHeight && r.bottom > 0;
    });
  }
  await tap("Сыграть ещё раз");
  assert.equal(await area.getAttribute("data-finish"), "false");
  await area.locator(".g-top").waitFor();
}
