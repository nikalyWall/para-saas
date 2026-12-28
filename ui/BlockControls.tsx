"use client";
import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  CalendarClock,
  ChartNoAxesColumn,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  GraduationCap,
  Gamepad2,
  ImagePlus,
  Images,
  LayoutGrid,
  ListOrdered,
  MousePointerClick,
  PanelsTopLeft,
  Quote,
  Text,
  Trash2,
  UserRound,
  Plus,
} from "lucide-react";
import {
  blockTitles,
  homeId,
  externalLink,
  type Block,
  type BlockKind,
  type Site,
} from "../lib/site";
import { Field } from "./Basics";

const library = [
  ["game", Gamepad2, "Пробное задание, подсказки и результат до записи"],
  ["lesson", CalendarClock, "Ставка, длительность и формат основного урока"],
  ["course", BookOpen, "Ещё один вид урока со своей ценой и временем"],
  ["cards", LayoutGrid, "Предметы, уровни и цели учеников"],
  ["steps", ListOrdered, "Этапы обучения по порядку"],
  ["education", GraduationCap, "Дипломы, курсы и опыт преподавания"],
  ["stats", ChartNoAxesColumn, "Факты, длительность курса и размер группы"],
  ["about", UserRound, "Ваш подход к преподаванию"],
  ["quote", Quote, "Отзыв ученика или родителя"],
  ["faq", CircleHelp, "Вопросы и раскрывающиеся ответы"],
  ["photo", ImagePlus, "Одна иллюстрация или фотография с подписью"],
  ["feature", PanelsTopLeft, "Фото рядом с описанием"],
  ["gallery", Images, "Работы, материалы и сертификаты"],
  ["text", Text, "Заголовок и абзацы текста"],
  ["button", MousePointerClick, "Переход к записи, странице или материалам"],
] as const;
export function BlockLibrary({
  blocks,
  insert,
}: {
  blocks: Block[];
  insert: (k: BlockKind) => void;
}) {
  return (
    <div className="ed-library">
      {library
        .filter(
          ([kind]) =>
            kind !== "lesson" || !blocks.some((b) => b.kind === "lesson"),
        )
        .map(([kind, Icon, description]) => (
          <button
            type="button"
            aria-label={blockTitles[kind]}
            key={kind}
            onClick={() => insert(kind)}
          >
            <Icon />
            <span>
              {blockTitles[kind]}
              <small>{description}</small>
            </span>
            <ChevronRight />
          </button>
        ))}
    </div>
  );
}

type Edit = (patch: Partial<Block>, group?: string) => void;
export function Destination({ s, b, edit }: { s: Site; b: Block; edit: Edit }) {
  const to = b.destination ?? "contact";
  const external =
    to !== "none" &&
    to !== "contact" &&
    !to.startsWith("page:") &&
    !to.startsWith("block:");
  const sections = s.blocks.filter(
    (part) => part.visible && part.id !== b.id && part.kind !== "contact",
  );
  const missing =
    to.startsWith("page:") &&
    to !== "page:" + homeId &&
    !s.pages?.some((p) => p.visible && p.id === to.slice(5));
  const missingBlock =
    to.startsWith("block:") &&
    !sections.some((part) => part.id === to.slice(6));
  return (
    <div className="ed-section">
      <label className="w-label">
        Куда ведёт кнопка
        <select
          className="w-input"
          value={external ? "external" : to}
          onChange={(e) =>
            edit({
              destination:
                e.target.value === "external" ? "https://" : e.target.value,
            })
          }
        >
          <option value="contact">Запись на урок</option>
          <option value="external">Внешняя ссылка</option>
          {sections.length > 0 && (
            <optgroup label="Блок на этой странице">
              {sections.map((part, index) => (
                <option key={part.id} value={"block:" + part.id}>
                  {index + 1}. {part.title || blockTitles[part.kind]}
                </option>
              ))}
            </optgroup>
          )}
          <optgroup label="Страница сайта">
            <option value={"page:" + homeId}>Главная</option>
            {s.pages
              ?.filter((p) => p.visible)
              .map((p) => (
                <option key={p.id} value={"page:" + p.id}>
                  {p.title || "Без названия"}
                </option>
              ))}
          </optgroup>
          {missing && <option value={to}>Страница недоступна</option>}
          {missingBlock && <option value={to}>Блок недоступен</option>}
          {b.kind === "hero" && <option value="none">Скрыть кнопку</option>}
        </select>
      </label>
      {external && (
        <Field
          title="Ссылка на материалы"
          type="url"
          maxLength={600}
          placeholder="https://…"
          value={to}
          onChange={(e) => edit({ destination: e.target.value }, "destination")}
        />
      )}
      {missing && (
        <p className="w-err">Откройте страницу или выберите другую</p>
      )}
      {missingBlock && (
        <p className="w-err">Покажите блок или выберите другой</p>
      )}
      {external && !externalLink(to) && (
        <p className="w-hint">Укажите ссылку с https://</p>
      )}
    </div>
  );
}

export function SectionStyle({ b, edit }: { b: Block; edit: Edit }) {
  const photo = ["hero", "photo", "feature"].includes(b.kind);
  return (
    <details className="ed-disclosure">
      <summary>
        Оформление блока <ChevronDown />
      </summary>
      <div className="w-stack">
        <label className="w-label">
          Фон блока
          <select
            className="w-input"
            value={b.tone || "base"}
            onChange={(e) => edit({ tone: e.target.value as Block["tone"] })}
          >
            <option value="base">Основной</option>
            <option value="wash">С оттенком</option>
            <option value="contrast">Контрастный</option>
          </select>
        </label>
        <label className="w-label">
          Отступы
          <select
            className="w-input"
            value={b.spacing || "normal"}
            onChange={(e) =>
              edit({ spacing: e.target.value as Block["spacing"] })
            }
          >
            <option value="tight">Компактные</option>
            <option value="normal">Обычные</option>
            <option value="airy">Большие</option>
          </select>
        </label>
        {!["button", "contact", "photo", "quote"].includes(b.kind) && (
          <label className="w-label">
            Расположение
            <select
              className="w-input"
              value={b.layout || "default"}
              onChange={(e) =>
                edit({ layout: e.target.value as Block["layout"] })
              }
            >
              <option value="default">Как в шаблоне</option>
              <option value="center">По центру</option>
              {[
                "hero",
                "game",
                "text",
                "about",
                "faq",
                "feature",
                "lesson",
                "course",
              ].includes(b.kind) && (
                <option value="reverse">Поменять колонки местами</option>
              )}
            </select>
          </label>
        )}
        {photo && (
          <>
            <Field
              title="Описание изображения"
              value={b.alt || ""}
              maxLength={180}
              onChange={(e) => edit({ alt: e.target.value }, "alt")}
            />
            <label className="w-label">
              Кадрирование фото
              <select
                className="w-input"
                value={b.crop || ""}
                onChange={(e) =>
                  edit({ crop: (e.target.value || undefined) as Block["crop"] })
                }
              >
                <option value="">Как в шаблоне</option>
                <option value="fit">Показать целиком</option>
                <option value="fill">Заполнить область</option>
                <option value="round">В круге</option>
              </select>
            </label>
          </>
        )}
      </div>
    </details>
  );
}

const labels = {
  cards: ["Направление", "Описание", "Добавить направление"],
  steps: ["Этап", "Что изучаем", "Добавить этап"],
  education: [
    "Год или период",
    "Учебное заведение, специальность или опыт",
    "Добавить запись",
  ],
  stats: ["Значение", "Подпись", "Добавить факт"],
  faq: ["Вопрос", "Ответ", "Ещё вопрос"],
  gallery: ["Подпись", "Фото", "Добавить фото"],
};
export function ItemList({
  b,
  edit,
  renderImage,
}: {
  b: Block;
  edit: Edit;
  renderImage: (
    image: string,
    update: (value: string) => void,
  ) => React.ReactNode;
}) {
  const [picked, pick] = useState(0);
  if (!Object.hasOwn(labels, b.kind)) return null;
  const [title, text, add] = labels[b.kind as keyof typeof labels];
  const gallery = b.kind === "gallery";
  const patch = (
    index: number,
    field: "title" | "text" | "image",
    value: string,
  ) =>
    edit(
      {
        items: b.items.map((row, i) =>
          i === index ? { ...row, [field]: value } : row,
        ),
      },
      "items" + index + field,
    );
  function move(i: number, delta: number) {
    const items = b.items.slice();
    items.splice(i + delta, 0, ...items.splice(i, 1));
    edit({ items });
    pick(i + delta);
  }
  return (
    <>
      {b.items.map((item, i) => (
        <div className="w-stack ed-faq" key={i}>
          <div className="w-flex spread">
            <b>
              {text === "Фото" ? "Фото" : title} {i + 1}
            </b>
            <div className="ed-arrows">
              <button
                type="button"
                className="w-icon"
                disabled={i === 0}
                aria-label="Переместить элемент выше"
                onClick={() => move(i, -1)}
              >
                <ArrowUp />
              </button>
              <button
                type="button"
                className="w-icon"
                disabled={i === b.items.length - 1}
                aria-label="Переместить элемент ниже"
                onClick={() => move(i, 1)}
              >
                <ArrowDown />
              </button>
              <button
                type="button"
                className="w-icon"
                aria-label={
                  b.kind === "faq" ? "Убрать вопрос" : "Убрать элемент"
                }
                onClick={() => {
                  edit({ items: b.items.filter((_, j) => i !== j) });
                  pick(0);
                }}
              >
                <Trash2 />
              </button>
            </div>
          </div>
          {gallery && (
            <button
              type="button"
              className="w-link"
              onClick={() => pick(i === picked ? -1 : i)}
            >
              {i === picked ? "Свернуть выбор" : "Выбрать фото"}
              <ChevronDown />
            </button>
          )}
          {gallery &&
            i === picked &&
            renderImage(item.image || "none", (value) =>
              patch(i, "image", value),
            )}
          <Field
            title={title + " " + (i + 1)}
            value={item.title}
            maxLength={180}
            onChange={(e) => patch(i, "title", e.target.value)}
          />
          {!gallery && (
            <label className="w-label">
              {text}
              <textarea
                className="w-input"
                rows={3}
                value={item.text}
                maxLength={1000}
                onChange={(e) => patch(i, "text", e.target.value)}
              />
            </label>
          )}
        </div>
      ))}
      <button
        type="button"
        className="w-button"
        disabled={b.items.length >= 10}
        onClick={() => {
          pick(b.items.length);
          edit({
            items: [
              ...b.items,
              { title: "", text: "", ...(gallery && { image: "none" }) },
            ],
          });
        }}
      >
        <Plus />
        {add}
      </button>
    </>
  );
}
