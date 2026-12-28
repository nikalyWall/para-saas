import test from "node:test";
import assert from "node:assert/strict";
import {
  activityIssue,
  equation,
  games,
  makeChallenge,
  maze,
  order,
  partsOf,
} from "../lib/activities";
import { makeSite, publicationIssues, visibleSite } from "../lib/site";
import { readSite } from "../lib/site-schema";
import {
  startFrom,
  templateIds,
  lessonTemplates,
  previewCover,
  trialFor,
} from "../lib/site-presets";
import { teacherPhotos } from "../lib/teacher-photos";
import { firstDraft, subjects } from "../lib/site-start";

test("В каждом направлении есть своя обложка, фото и пробное задание", () => {
  assert.equal(
    new Set(templateIds.map((key) => lessonTemplates[key].image)).size,
    templateIds.length,
  );
  assert.equal(templateIds.length, 13);
  assert.equal(Object.keys(teacherPhotos).length, 26);
  assert.deepEqual(
    new Set(templateIds.map((key) => lessonTemplates[key].task)),
    new Set(Object.keys(games)),
  );
  for (const id of templateIds) {
    const sample = firstDraft("Анна Белова", undefined, id);
    const cover = previewCover(id);
    const active = sample.blocks.filter((b) => b.visible && b.kind === "game");
    assert.equal(sample.look, id);
    assert.equal(sample.image, cover.image);
    assert.equal(sample.blocks[0].title, cover.blocks[0].title);
    assert.equal(active.length, 1);
    assert.equal(active[0].game?.kind, lessonTemplates[id].task);
    assert.equal(activityIssue(active[0].game), "");
    assert.deepEqual(active[0].game, trialFor(id).game);
    assert.ok(Object.hasOwn(teacherPhotos, sample.image));
    for (const part of sample.blocks) {
      if (["feature", "gallery", "photo"].includes(part.kind)) {
        assert.ok(Object.hasOwn(teacherPhotos, part.image));
        for (const item of part.items)
          if (item.image) assert.ok(Object.hasOwn(teacherPhotos, item.image));
      }
    }
  }
  for (const subject of subjects) {
    assert.ok(firstDraft("Александр", subject).blocks.some((b) => b.game));
  }
});

test("Старые иллюстрации читаются, а загруженное фото и контакты остаются при смене стиля", () => {
  const old = makeSite("Лидия", "История");
  for (const image of ["cat", "happy", "kitten", "study", "bloom"]) {
    const draft = readSite({ ...old, image });
    assert.equal(draft.image, image);
    assert.equal(draft.look, undefined);
    assert.equal(
      draft.blocks.some((b) => b.game),
      false,
    );
    assert.equal(
      startFrom(draft, "coding").image,
      lessonTemplates.coding.image,
    );
  }
  const img = "pic:2aee4400-e55a-4dd9-9c79-3f16e89f7bd3";
  old.image = img;
  old.blocks[0].alt = "Портрет";
  old.price = 1740;
  old.slug = "lidia";
  old.publicEmail = "teacher@example.invalid";
  for (const id of templateIds) {
    const draft = readSite(JSON.parse(JSON.stringify(startFrom(old, id))));
    assert.equal(draft.image, img);
    assert.equal(draft.blocks[0].alt, "Портрет");
    assert.equal(draft.price, 1740);
    assert.equal(draft.publicEmail, old.publicEmail);
    assert.equal(draft.slug, old.slug);
  }
});

test("Сохранение незавершённой игры, запрет публикации и скрытие блока", () => {
  const site = firstDraft("Лидия", undefined, "chemistry");
  site.slug = "lidia";
  site.publicEmail = "teacher@example.invalid";
  const part = site.blocks.find((b) => b.game)!;
  part.game!.cards[0].front = "";
  part.title = "Черновик вопросов";
  const wire = () => readSite(JSON.parse(JSON.stringify(site)));
  assert.equal(wire().blocks.find((b) => b.game)?.game?.cards[0].front, "");
  assert.equal(publicationIssues(wire(), "site")[0].blockId, part.id);
  part.visible = false;
  assert.deepEqual(publicationIssues(wire(), "site"), []);
  assert.ok(!JSON.stringify(visibleSite(wire())).includes("Черновик вопросов"));
  assert.throws(() => readSite({ ...site, look: "unknown" }));
  assert.throws(() =>
    readSite({
      ...site,
      blocks: site.blocks.map((b) =>
        b === part ? { ...b, game: { kind: "bogus", cards: [] } } : b,
      ),
    }),
  );
  part.game!.cards = Array(7).fill({ front: "Li", back: "Литий" });
  assert.throws(wire);
  part.game = { kind: "quiz", cards: [{ front: "Q", back: "A" }] };
  assert.throws(wire);
});
test("Можно проверять ударение, повторяющиеся слова и карточки из нескольких слов", () => {
  const quiz = trialFor("russian").game;
  assert.equal(activityIssue(quiz), "");
  quiz.cards[1].other![0] = quiz.cards[1].back + " ";
  assert.ok(activityIssue(quiz));
  const pairs = makeChallenge("pairs").game;
  pairs.cards[1].front = pairs.cards[0].front;
  assert.ok(activityIssue(pairs));
  assert.deepEqual(partsOf(" A | В словах |  третий фрагмент  "), [
    "A",
    "В словах",
    "третий фрагмент",
  ]);
  assert.deepEqual(partsOf("  How do  you do? "), ["How", "do", "you", "do?"]);
  const same = { front: "Соберите слово", back: "я я" };
  assert.ok(activityIssue({ kind: "phrase", cards: [same] }));
  for (let n = 2; n <= 12; n++)
    for (let seed = 0; seed < 18; seed++) {
      const input = Array.from({ length: n }, (_, i) => i);
      assert.notDeepEqual(order(n, seed), input);
      assert.deepEqual(
        order(n, seed).sort((a, b) => a - b),
        input,
      );
    }
});
test("Три раунда на обоих уровнях решаются, все пути укладываются в бюджет шагов", () => {
  for (const advanced of [true, false])
    for (let round = 0; round < 3; round++)
      for (let seed = 0; seed < 24; seed++) {
        const e = equation(round, advanced, seed);
        assert.ok(
          Number.isInteger(e.solution) && e.solution >= 0 && e.solution <= 12,
        );
        assert.equal(e.factor * e.solution + e.offset, e.goal);
        const m = maze(round, advanced, seed);
        assert.equal(m.tiles[m.start], "S");
        assert.equal(m.tiles[m.goal], "F");
        const at = m.shortest.reduce((pos, move) => {
          const next = m.step(pos, move);
          assert.ok(next >= 0 && m.tiles[next] !== "#");
          return next;
        }, m.start);
        assert.equal(at, m.goal);
        assert.equal(m.limit - m.shortest.length, advanced ? 0 : 2);
        assert.equal(m.step(0, 3), -1);
        assert.equal(m.step(4, 1), -1);
      }
});
