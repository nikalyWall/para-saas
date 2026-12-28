"use client";
import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ArrowLeft,
  Smartphone,
  Monitor,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  FileText,
  House,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import {
  homeId,
  maxPages,
  pageMeta,
  slugify,
  type Site,
  type SitePage,
} from "../lib/site";
import {
  copyPage,
  createPage,
  lessonTemplates,
  pageTypes,
  startFrom,
  uniquePath,
  type PagePreset,
  type LessonTemplate,
} from "../lib/site-presets";
import { Field, Sheet } from "./Basics";
import { TemplateGallery } from "./TemplateGallery";
import { TeacherSite } from "./TeacherSite";

export function Pages({
  site: s,
  page,
  change,
  navigate,
  openTemplates,
}: {
  site: Site;
  page?: SitePage;
  change: (s: Site, group?: string) => void;
  navigate: (id: string, edit?: boolean) => void;
  openTemplates: () => void;
}) {
  const [adding, add] = useState(false),
    [removing, remove] = useState(false);
  const pages = s.pages || [],
    index = page ? pages.indexOf(page) : -1;
  const full = pages.length >= maxPages - 1;
  const key = page?.id || homeId;
  const seo = (page ? page.seo : s.seo) || { title: "", description: "" };
  const auto = pageMeta(
    { ...s, seo: undefined },
    page ? { ...page, seo: undefined } : undefined,
  );
  function patch(diff: Partial<SitePage>, group = "") {
    change(
      { ...s, pages: pages.map((p) => (p === page ? { ...p, ...diff } : p)) },
      group ? key + group : "",
    );
  }
  function meta(field: "title" | "description", value: string) {
    const next = { ...seo, [field]: value };
    if (page) patch({ seo: next }, "seo" + field);
    else change({ ...s, seo: next }, "home-seo" + field);
  }
  function move(delta: number) {
    const next = [...pages];
    next.splice(index + delta, 0, ...next.splice(index, 1));
    change({ ...s, pages: next });
  }
  function insert(preset: PagePreset | "copy") {
    if (full) return;
    const next = preset === "copy" ? copyPage(s, page) : createPage(s, preset);
    change({ ...s, pages: [...pages, next] });
    add(false);
    navigate(next.id);
  }
  const path = "/t/" + (s.slug || "ваш-адрес") + (page ? "/" + page.slug : "");
  const duplicate =
    page &&
    page.visible &&
    pages.some((p) => p !== page && p.visible && p.slug === page.slug);
  return (
    <div className="w-stack">
      <div className="ed-section">
        <div className="w-flex spread">
          <h2>Страницы</h2>
          <span className="w-hint">
            {pages.length + 1} из {maxPages}
          </span>
        </div>
        <p className="w-hint">
          Открытые страницы появятся в меню сайта после публикации.
        </p>
      </div>
      <div className="ed-pages">
        <button
          type="button"
          aria-pressed={!page}
          onClick={() => navigate(homeId)}
        >
          <House />
          <span>Главная</span>
          {!page && <Check />}
        </button>
        {pages.map((p) => (
          <button
            type="button"
            key={p.id}
            aria-pressed={p === page}
            onClick={() => navigate(p.id)}
          >
            {p.visible ? <FileText /> : <EyeOff />}
            <span>{p.title || "Без названия"}</span>
            {p === page && <Check />}
          </button>
        ))}
        <button
          type="button"
          className="ed-new-page"
          onClick={() => add(true)}
          disabled={full}
        >
          <Plus />
          {full ? "Достигнут лимит" : "Добавить страницу"}
        </button>
      </div>
      <div className="ed-faq w-stack">
        <div className="w-flex spread">
          <h3>{page ? "Настройки страницы" : "Главная"}</h3>
          <div className="w-flex ed-page-tools">
            {page && (
              <>
                <button
                  type="button"
                  className="w-icon"
                  disabled={index === 0}
                  onClick={() => move(-1)}
                  aria-label="Страницу выше"
                  title="Страницу выше"
                >
                  <ArrowUp />
                </button>
                <button
                  type="button"
                  className="w-icon"
                  disabled={index === pages.length - 1}
                  onClick={() => move(1)}
                  aria-label="Страницу ниже"
                  title="Страницу ниже"
                >
                  <ArrowDown />
                </button>
                <button
                  type="button"
                  className="w-icon"
                  onClick={() => patch({ visible: !page.visible })}
                  title={page.visible ? "Скрыть страницу" : "Показать страницу"}
                  aria-label={
                    page.visible ? "Скрыть страницу" : "Показать страницу"
                  }
                >
                  {page.visible ? <Eye /> : <EyeOff />}
                </button>
              </>
            )}
          </div>
        </div>
        {page && (
          <>
            {!page.visible && (
              <div className="ed-issue">
                <p>Страница скрыта. Посетители её не увидят.</p>
                <button
                  className="w-link"
                  onClick={() => patch({ visible: true })}
                >
                  Показать на сайте
                </button>
              </div>
            )}
            <Field
              title="Название в меню"
              value={page.title}
              maxLength={42}
              onChange={(e) => {
                const title = e.target.value;
                const others = pages.filter((p) => p !== page);
                const follows =
                  !page.slug || uniquePath(page.title, others) === page.slug;
                const [cover, ...rest] = page.blocks;
                patch(
                  {
                    title,
                    ...(follows && { slug: uniquePath(title, others) }),
                    ...(cover.title === page.title && {
                      blocks: [{ ...cover, title }, ...rest],
                    }),
                  },
                  "name",
                );
              }}
            />
            <Field
              title="Адрес страницы"
              maxLength={40}
              value={page.slug}
              onChange={(e) =>
                patch(
                  {
                    slug: e.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9-]/g, ""),
                  },
                  "slug",
                )
              }
            />
            {!page.slug && (
              <button
                type="button"
                className="w-link"
                onClick={() => patch({ slug: slugify(page.title) || "page" })}
              >
                Взять из названия
              </button>
            )}
            {duplicate && (
              <span className="w-err">Такой адрес уже есть на сайте</span>
            )}
          </>
        )}
        <p className="w-hint">{path}</p>
        <button
          type="button"
          className="w-button"
          onClick={() => navigate(key, true)}
        >
          Редактировать блоки <ChevronRight />
        </button>
      </div>
      <div className="ed-faq w-stack">
        <h3 className="w-flex">
          <Search /> Заголовок и описание
        </h3>
        <Field
          title="Заголовок вкладки"
          value={seo.title}
          maxLength={100}
          placeholder={auto.title}
          onChange={(e) => meta("title", e.target.value)}
        />
        <label className="w-label">
          Описание для ссылки
          <textarea
            rows={3}
            value={seo.description}
            placeholder={auto.description}
            maxLength={240}
            className="w-input"
            onChange={(e) => meta("description", e.target.value)}
          />
        </label>
        <div className="ed-snippet">
          <small>{path}</small>
          <b>{seo.title || auto.title}</b>
          <p>{seo.description || auto.description}</p>
        </div>
        <p className="w-hint">
          Если оставить поля пустыми, возьмём текст с обложки.
        </p>
      </div>
      <div className="ed-faq w-stack">
        <button
          type="button"
          className="w-button"
          onClick={() => insert("copy")}
          disabled={full}
        >
          <Copy />
          Дублировать страницу
        </button>
        {page && (
          <button
            className="w-button danger"
            type="button"
            onClick={() => remove(true)}
          >
            <Trash2 />
            Удалить страницу
          </button>
        )}
        <button type="button" className="w-link" onClick={openTemplates}>
          Шаблоны сайта для репетиторов <ChevronRight />
        </button>
      </div>
      {adding && (
        <Sheet title="Добавить страницу" close={() => add(false)}>
          <div className="ed-list">
            {pageTypes.map(([id, label]) => (
              <button type="button" key={id} onClick={() => insert(id)}>
                <Plus />
                {label}
                <ChevronRight />
              </button>
            ))}
          </div>
        </Sheet>
      )}
      {removing && page && (
        <Sheet title="Удалить страницу?" close={() => remove(false)}>
          <p>
            «{page.title}» и её блоки исчезнут из черновика. На сайте они
            останутся до следующей публикации.
          </p>
          <button
            className="w-button danger"
            onClick={() => {
              change({ ...s, pages: pages.filter((p) => p !== page) });
              remove(false);
              navigate(homeId);
            }}
          >
            Удалить из черновика
          </button>
        </Sheet>
      )}
    </div>
  );
}

export function TemplatePicker({
  site,
  apply,
  initial,
}: {
  site: Site;
  apply: (s: Site) => void;
  initial?: LessonTemplate;
}) {
  const [choice, choose] = useState<{ key: LessonTemplate; site: Site } | null>(
    () => (initial ? { key: initial, site: startFrom(site, initial) } : null),
  );
  const [page, go] = useState(homeId);
  const [phone, device] = useState(false);
  function pick(key?: LessonTemplate) {
    choose(key ? { key, site: startFrom(site, key) } : null);
    go(homeId);
    document
      .querySelector(".ed-template-picker")
      ?.closest("dialog")
      ?.scrollTo({ top: 0 });
  }
  return (
    <div className="ed-template-picker">
      <div hidden={!!choice}>
        <TemplateGallery choose={pick} />
      </div>
      {choice && (
        <div className="ed-template-preview">
          <div className="ed-choose-toolbar">
            <button
              type="button"
              className="w-button quiet"
              onClick={() => pick()}
            >
              <ArrowLeft />
              Все шаблоны
            </button>
            <strong>{lessonTemplates[choice.key].label}</strong>
            <div className="ed-segment">
              <button
                type="button"
                aria-label="Шаблон на компьютере"
                aria-pressed={!phone}
                onClick={() => device(false)}
              >
                <Monitor />
              </button>
              <button
                type="button"
                aria-label="Шаблон на телефоне"
                aria-pressed={phone}
                onClick={() => device(true)}
              >
                <Smartphone />
              </button>
            </div>
          </div>
          <div
            className="ed-example"
            data-phone={phone}
            key={choice.key + page}
          >
            <TeacherSite
              site={choice.site}
              pageId={page}
              mode="preview"
              onNavigate={(id) => {
                go(id);
                document.querySelector(".ed-example")?.scrollTo({ top: 0 });
              }}
            />
          </div>
          <div className="ed-choose-actions">
            <p className="w-hint">
              Шаблон заменит страницы и оформление черновика. Имя, адрес,
              загруженное фото обложки, ставка и контакты сохранятся. Действие
              можно отменить.
            </p>
            <button
              type="button"
              className="w-button bright"
              onClick={() => apply(choice.site)}
            >
              Применить шаблон
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
