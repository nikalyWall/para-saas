import test from "node:test";
import assert from "node:assert/strict";
import {
  block,
  contactLinks,
  externalLink,
  homeId,
  lessonOptions,
  makeSite,
  pageMeta,
  pageView,
  publicationIssues,
  sitePictures,
  visibleSite,
  writePage,
  type Site,
} from "../lib/site";
import {
  copyPage,
  createPage,
  lessonTemplates,
  startFrom,
  type LessonTemplate,
} from "../lib/site-presets";
import { readSite } from "../lib/site-schema";
import { parseSite } from "../lib/validate";
import type { DB } from "../lib/db";

function sample(): Site {
  const s = makeSite("Лидия Иванова", "Биология");
  s.slug = "lidia";
  s.links.telegram = "@example_tutor";
  return s;
}
test("Все шаблоны репетиторов сохраняются без потери данных и доступны для публикации", () => {
  for (const key of Object.keys(lessonTemplates) as LessonTemplate[]) {
    const s = startFrom(sample(), key);
    assert.deepEqual(publicationIssues(s, "site"), [], key);
    const wire = JSON.parse(JSON.stringify(s));
    assert.deepEqual(readSite(wire), wire, key);
    assert.equal(s.name, "Лидия Иванова");
    assert.equal(s.links.telegram, "@example_tutor");
  }
});
test("Изменения обложки и блоков дополнительной страницы не меняют главную", () => {
  const s = sample();
  const page = createPage(s, "program");
  s.pages = [page];
  const view = pageView(s, page);
  const updated = writePage(s, page, {
    ...view,
    image: "blue",
    blocks: [{ ...view.blocks[0], title: "Мой план" }, ...view.blocks.slice(1)],
  });
  assert.equal(updated.pages?.[0].blocks[0].image, "blue");
  assert.equal(updated.pages?.[0].blocks[0].title, "Мой план");
  assert.equal(updated.blocks, s.blocks);
  assert.equal(updated.image, s.image);
  assert.equal(page.blocks[0].title, "Программа");
  const duplicate = copyPage(s, page);
  assert.notEqual(duplicate.id, page.id);
  assert.equal(duplicate.visible, false);
  assert.notEqual(duplicate.blocks[0].id, page.blocks[0].id);
  assert.notEqual(duplicate.slug, page.slug);
  assert.equal(
    pageMeta(updated, updated.pages?.[0]).title,
    "Программа · Лидия Иванова",
  );
});
test("Проверка указывает на битую кнопку и дубликат адреса до публикации", () => {
  const s = sample();
  const page = createPage(s, "faq"),
    other = createPage(s, "faq");
  s.pages = [page, other];
  s.blocks[0].destination = "page:" + page.id;
  assert.equal(publicationIssues(s, "site")[0].pageId, other.id);
  other.slug = "other";
  assert.deepEqual(publicationIssues(s, "site"), []);
  page.visible = false;
  const [issue] = publicationIssues(s, "site");
  assert.equal(issue.blockId, s.blocks[0].id);
  assert.equal(issue.pageId, homeId);
  assert.equal(issue.tab, "blocks");
  s.blocks[0].destination = "https://example.org/lesson";
  assert.deepEqual(publicationIssues(s, "site"), []);
  assert.equal(externalLink("javascript:alert(1)"), "");
  assert.equal(
    externalLink("https://example.org/lesson"),
    s.blocks[0].destination,
  );
  s.publicPhone = "+7 (999) 000-00-00";
  s.publicEmail = "demo@example.invalid";
  assert.deepEqual(
    contactLinks(s).map((l) => l.url),
    [
      "https://t.me/example_tutor",
      "mailto:demo@example.invalid",
      "tel:+79990000000",
    ],
  );
});
test("Фотографии и уроки скрытых секций не попадают в открытую часть", async () => {
  const s = sample(),
    page = createPage(s, "examples");
  s.pages = [page];
  const pic = "pic:" + crypto.randomUUID();
  page.blocks[1].items[0].image = pic;
  page.blocks.splice(2, 0, block("course", "custom"));
  assert.deepEqual(sitePictures(visibleSite(s)), [pic]);
  assert.equal(lessonOptions(s).length, 2);
  page.visible = false;
  assert.deepEqual(sitePictures(visibleSite(s)), []);
  assert.equal(lessonOptions(s).length, 1);
  assert.ok(!JSON.stringify(visibleSite(s)).includes(page.id));
  await assert.rejects(
    parseSite({ rows: async () => [] } as unknown as DB, "owner", s),
    /фото/,
  );
  page.visible = true;
  page.blocks[1].visible = false;
  page.blocks[2].visible = false;
  assert.deepEqual(sitePictures(visibleSite(s)), []);
  assert.equal(lessonOptions(s).length, 1);
});
test("Вложенные страницы проходят те же проверки, что и главная", () => {
  const s = sample(),
    page = createPage(s, "blank");
  s.pages = [page];
  assert.throws(() => readSite({ ...s, pages: [page, page] }));
  assert.throws(() => readSite({ ...s, pages: [{ ...page, id: homeId }] }));
  assert.throws(() => readSite({ ...s, background: "red" }));
  assert.throws(() => readSite({ ...s, pages: [{ ...page, blocks: [] }] }));
  page.blocks[0].visible = false;
  assert.throws(() => readSite(s));
  page.blocks[0].visible = true;
  page.blocks[0].image = "https://example.invalid/x.png";
  assert.throws(() => readSite(s));
});
