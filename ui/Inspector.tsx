"use client";
import RangeSlider from "@/components/liquid-glass/controls/RangeSlider";
import { useRef, useState } from "react";
import {
  Copy,
  Check,
  Trash2,
  Plus,
  ChevronRight,
  GripVertical,
  Eye,
  EyeOff,
  ArrowLeft,
  Upload,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import {
  type Site,
  type Theme,
  art,
  templates,
  channels,
  type Channel,
  messenger,
  slugify,
  maxBlocks,
  palette,
  contrast,
  withTemplate,
  blockTitles,
} from "../lib/site";
import { Destination, ItemList, SectionStyle } from "./BlockControls";
import { cost, formats, money } from "../lib/shared";

import { Field, Alert } from "./Basics";
import { SiteArt } from "./SiteArt";
import { GameFields } from "./GameFields";
import { lessonTemplates } from "../lib/site-presets";
import { teacherPhotos } from "../lib/teacher-photos";
import { coverLooks, type CoverLook } from "../lib/covers";
import { message } from "../lib/client";

export type Tab = "app" | "pages" | "blocks" | "theme" | "contact" | "publish";
type Props = {
  site: Site;
  select: (id: string) => void;
  selected: string;
  change: (site: Site, group?: string) => void;
  move: (id: string, delta: number) => void;
  tab: Tab;
  insert: () => void;
  duplicate: (id: string) => void;
  pictures: string[];
  uploaded: (value: string) => void;
  chooseTemplate: () => void;
  secondary: boolean;
  defaultLabel: string;
};
function Images({
  value,
  update,
  pictures,
  uploaded,
}: {
  value: string;
  update: (s: string) => void;
  pictures: string[];
  uploaded: (value: string) => void;
}) {
  const file = useRef<HTMLInputElement>(null);
  const latest = useRef(update);
  latest.current = update;
  const [busy, set] = useState(false),
    [error, warn] = useState("");
  async function upload(pic: File) {
    set(true);
    warn("");
    try {
      if (pic.size > 6 * 1024 * 1024)
        throw new Error("Выберите фото размером до 6 МБ");
      const r = await fetch("/api/portrait", {
        method: "POST",
        headers: { "Content-Type": pic.type },
        body: pic,
      });
      const body = await r.json();
      if (!r.ok) throw new Error(body.error);
      uploaded(body.image);
      if (file.current) latest.current(body.image);
    } catch (e) {
      warn(message(e));
    } finally {
      set(false);
    }
  }
  return (
    <div className="w-stack ed-images">
      <div className="w-label">Фотографии для сайта</div>
      <div className="ed-grid-art">
        {Object.entries(art)
          .filter(([k]) => k === "none" || Object.hasOwn(teacherPhotos, k))
          .map(([k, { label: name }]) => (
            <button
              key={k}
              type="button"
              title={name}
              aria-label={name}
              aria-pressed={value === k}
              onClick={() => update(k)}
            >
              {k === "none" ? "Нет" : <SiteArt image={k} preview />}
            </button>
          ))}
      </div>
      {pictures.length > 0 && (
        <details className="ed-disclosure">
          <summary>
            Мои фото · {pictures.length}
            <ChevronRight />
          </summary>
          <div className="ed-grid-art ed-own-art">
            {pictures.map((src, i) => (
              <button
                type="button"
                key={src}
                aria-label={"Моё фото " + (i + 1)}
                aria-pressed={src === value}
                onClick={() => update(src)}
              >
                <SiteArt image={src} preview />
              </button>
            ))}
          </div>
        </details>
      )}
      <button
        type="button"
        className="w-button"
        disabled={busy}
        onClick={() => file.current?.click()}
      >
        <Upload />
        {busy ? "Загружаем…" : "Загрузить фото"}
      </button>
      <input
        hidden
        type="file"
        ref={file}
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) upload(f);
        }}
      />
      <p className="w-hint">JPEG, PNG или WebP до 6 МБ</p>
      <Alert error={error} />
    </div>
  );
}
export function Inspector({
  site: s,
  select,
  selected,
  change,
  move,
  tab,
  insert,
  duplicate,
  pictures,
  uploaded,
  chooseTemplate,
  secondary,
  defaultLabel,
}: Props) {
  const [over, hover] = useState("");
  const from = useRef("");
  const patch = (diff: Partial<Site>, key = "") =>
    change({ ...s, ...diff }, key);
  const selectedBlock = s.blocks.find((b) => b.id === selected);
  const parts = s.blocks;
  const last = parts.length - 1;
  const b = tab === "contact" ? parts[last] : selectedBlock;
  function edit(part: Partial<(typeof parts)[number]>, key = "") {
    if (!b) return;
    patch(
      { blocks: parts.map((p) => (p.id === b.id ? { ...p, ...part } : p)) },
      key ? b.id + key : "",
    );
  }
  const colors = palette(s);
  const original = s.look ? lessonTemplates[s.look] : undefined;
  const coverTheme = original?.theme === s.theme ? original : undefined;
  const coverOverride =
    s.align === "center" ||
    parts[0].crop ||
    (parts[0].layout && parts[0].layout !== "default");
  const applyLook = (look?: CoverLook) =>
    patch({
      look,
      ...(look && {
        align: "split",
        image:
          s.image.startsWith("pic:") || Object.hasOwn(teacherPhotos, s.image)
            ? s.image
            : lessonTemplates[look].image,
        blocks: parts.map((part, i) =>
          i ? part : { ...part, layout: undefined, crop: undefined },
        ),
      }),
    });
  function images(value: string, update: (value: string) => void) {
    return (
      <Images
        value={value}
        update={update}
        pictures={pictures}
        uploaded={uploaded}
      />
    );
  }
  if (tab === "theme")
    return (
      <div className="w-stack">
        <div className="ed-section">
          <h2>Оформление</h2>
          <p className="w-hint">Смена стиля сохранит ваш текст и фото</p>
        </div>
        <label className="w-label">
          Композиция обложки
          <select
            className="w-input"
            value={s.look || ""}
            onChange={(e) => {
              const look = (e.currentTarget.value || undefined) as
                CoverLook | undefined;
              applyLook(look);
            }}
          >
            <option value="">Классическая</option>
            {Object.entries(coverLooks).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        {s.look && coverOverride && (
          <button
            type="button"
            className="w-link"
            onClick={() => applyLook(s.look)}
          >
            Вернуть расположение и форму фото
          </button>
        )}
        <div className="ed-themes">
          {(
            Object.entries(templates) as [Theme, (typeof templates)[Theme]][]
          ).map(([key, t]) => (
            <button
              type="button"
              key={key}
              aria-label={t.name}
              aria-pressed={key === s.theme}
              onClick={() => change(withTemplate(s, key))}
            >
              <span
                aria-hidden="true"
                style={{
                  background: t.paper,
                  color: t.ink,
                  fontFamily: t.font === "book" ? "Georgia,serif" : "inherit",
                }}
              >
                Аа
                <SiteArt image={t.image} preview />
              </span>
              <span>
                {t.name}
                {key === s.theme && <Check />}
              </span>
            </button>
          ))}
        </div>
        <div className="w-label">
          Заголовки
          <div className="ed-segment">
            {(["book", "sans", "mono"] as const).map((k) => (
              <button
                key={k}
                aria-pressed={s.font === k}
                type="button"
                onClick={() => patch({ font: k })}
                style={
                  k === "book"
                    ? { fontFamily: "Georgia,serif", fontSize: 16 }
                    : {}
                }
              >
                {k === "book" ? "Книжные" : k === "mono" ? "Моно" : "Простые"}
              </button>
            ))}
          </div>
        </div>
        <div className="w-label">
          Обложка
          <div className="ed-segment">
            {(["split", "center"] as const).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={s.align === k}
                onClick={() => patch({ align: k })}
              >
                {k === "split" ? "Рядом с фото" : "По центру"}
              </button>
            ))}
          </div>
        </div>
        <label className="w-label">
          Цвет кнопок
          <select
            className="w-input"
            value={s.color}
            onChange={(e) =>
              patch({
                color: e.target.value as Site["color"],
                accent:
                  e.target.value === "auto" ? coverTheme?.accent : undefined,
              })
            }
          >
            <option value="auto">Как в шаблоне</option>
            <option value="pine">Хвоя</option>
            <option value="cobalt">Кобальт</option>
            <option value="cherry">Вишня</option>
          </select>
        </label>
        <div className="w-row">
          {(["background", "accent"] as const).map((key) => (
            <label key={key} className="w-label">
              {key === "background" ? "Фон сайта" : "Акцент"}
              <span className="ed-color">
                <input
                  type="color"
                  value={key === "background" ? colors.paper : colors.accent}
                  onChange={(e) => patch({ [key]: e.target.value }, key)}
                />
                {key === "background" ? colors.paper : colors.accent}
              </span>
            </label>
          ))}
        </div>
        {contrast(colors.accent, colors.paper) < 3 && (
          <p className="w-hint">
            Кнопки сливаются с фоном. Выберите более контрастный цвет.
          </p>
        )}
        {(s.accent !== coverTheme?.accent ||
          s.background !== coverTheme?.background ||
          s.color !== "auto") && (
          <button
            type="button"
            className="w-link"
            onClick={() =>
              patch({
                color: "auto",
                accent: coverTheme?.accent,
                background: coverTheme?.background,
              })
            }
          >
            Вернуть цвета шаблона
          </button>
        )}
        <div className="ed-slider dark">
          <RangeSlider
            size="sm"
            min={0}
            max={2}
            step={1}
            label="Размер заголовков"
            showValue={false}
            theme="dark"
            color="#80baff"
            value={s.scale === "small" ? 0 : s.scale === "large" ? 2 : 1}
            onChange={(n) =>
              patch(
                { scale: (["small", "normal", "large"] as const)[n] },
                "scale",
              )
            }
          />
          <div className="w-flex spread w-hint">
            <span>Меньше</span>
            <span>Обычный</span>
            <span>Крупнее</span>
          </div>
        </div>
        <label className="w-label">
          Форма кнопок
          <select
            className="w-input"
            value={s.shape || "pill"}
            onChange={(e) => patch({ shape: e.target.value as Site["shape"] })}
          >
            <option value="pill">Круглые края</option>
            <option value="soft">Мягкие углы</option>
            <option value="square">Прямые углы</option>
          </select>
        </label>
        <button type="button" className="w-button" onClick={chooseTemplate}>
          Шаблоны для репетиторов
        </button>
      </div>
    );
  if (!b)
    return (
      <div className="w-stack">
        <div className="ed-section">
          <h2>Блоки страницы</h2>
          <p className="w-hint">
            Выберите блок для редактирования или перетащите его на новое место
          </p>
        </div>
        <div className="ed-blocks">
          {parts.map((item, i) => {
            const fixed = !i || i === last;
            return (
              <div
                key={item.id}
                className="ed-block"
                data-hover={item.id === over}
                draggable={!fixed}
                onDragStart={(e) => {
                  from.current = item.id;
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", item.id);
                }}
                onDragOver={(e) => {
                  if (!fixed && from.current) {
                    e.preventDefault();
                    hover(item.id);
                  }
                }}
                onDragEnd={() => {
                  hover("");
                  from.current = "";
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (!fixed && from.current)
                    move(
                      from.current,
                      i - parts.findIndex((p) => p.id === from.current),
                    );
                  hover("");
                  from.current = "";
                }}
              >
                {!fixed && <GripVertical className="ed-drag" aria-hidden />}
                <button
                  type="button"
                  className="ed-pick"
                  onClick={() => select(item.id)}
                >
                  <b>{blockTitles[item.kind]}</b>
                  <span>
                    {item.visible ? item.title || "Заполнить блок" : "Скрыт"}
                  </span>
                </button>
                {!fixed && (
                  <button
                    type="button"
                    className="w-icon"
                    onClick={() =>
                      patch({
                        blocks: parts.map((v) =>
                          v.id === item.id ? { ...v, visible: !v.visible } : v,
                        ),
                      })
                    }
                    aria-label={
                      (item.visible ? "Скрыть" : "Показать") +
                      " блок «" +
                      blockTitles[item.kind] +
                      "»"
                    }
                  >
                    {item.visible ? <Eye /> : <EyeOff />}
                  </button>
                )}
                <ChevronRight aria-hidden />
              </div>
            );
          })}
        </div>
        <button
          type="button"
          disabled={parts.length >= maxBlocks}
          className="w-button"
          onClick={insert}
        >
          <Plus />
          {parts.length >= maxBlocks
            ? "Максимум " + maxBlocks + " блока"
            : "Добавить блок"}
        </button>
      </div>
    );
  const index = parts.indexOf(b);
  const fixed = index === 0 || index === last;
  return (
    <div className="w-stack" key={b.id}>
      <div className="ed-section">
        {tab !== "contact" && (
          <button type="button" className="ed-back" onClick={() => select("")}>
            <ArrowLeft />
            Все блоки
          </button>
        )}
        <div className="w-flex spread">
          <h2>{blockTitles[b.kind]}</h2>
          {!fixed && (
            <div className="ed-arrows">
              <button
                type="button"
                aria-label="Выше"
                className="w-icon"
                disabled={index < 2}
                onClick={() => move(b.id, -1)}
              >
                <ArrowUp />
              </button>
              <button
                type="button"
                aria-label="Ниже"
                className="w-icon"
                disabled={index >= last - 1}
                onClick={() => move(b.id, 1)}
              >
                <ArrowDown />
              </button>
            </div>
          )}
        </div>
      </div>
      {!fixed && !b.visible && (
        <button className="w-button" onClick={() => edit({ visible: true })}>
          Блок скрыт · Показать
        </button>
      )}
      {b.kind === "hero" && !secondary && (
        <>
          <Field
            title="Ваше имя"
            autoComplete="name"
            value={s.name}
            placeholder="Анна Белова"
            maxLength={65}
            onChange={(e) =>
              patch(
                {
                  name: e.target.value,
                  slug:
                    !s.slug || s.slug === slugify(s.name)
                      ? slugify(e.target.value)
                      : s.slug,
                },
                "name",
              )
            }
          />
          <Field
            title="Предмет"
            value={s.subject}
            maxLength={80}
            onChange={(e) => {
              const subject = e.target.value;
              const title =
                b.title === s.subject + " без спешки"
                  ? subject + " без спешки"
                  : b.title;
              patch(
                { subject, blocks: [{ ...b, title }, ...parts.slice(1)] },
                "subject",
              );
            }}
          />
        </>
      )}
      <Field
        title={
          b.kind === "quote"
            ? "Автор отзыва"
            : b.kind === "photo"
              ? "Подпись к фото"
              : "Заголовок"
        }
        value={b.title}
        maxLength={b.kind === "course" ? 80 : 140}
        onChange={(e) => edit({ title: e.target.value }, "title")}
      />
      {[
        "hero",
        "game",
        "text",
        "quote",
        "about",
        "course",
        "lesson",
        "feature",
        "contact",
      ].includes(b.kind) && (
        <label className="w-label">
          {b.kind === "quote" ? "Отзыв" : "Текст"}
          <textarea
            rows={b.kind === "hero" ? 4 : 6}
            className="w-input"
            value={b.text}
            maxLength={2400}
            onChange={(e) => edit({ text: e.target.value }, "text")}
          />
        </label>
      )}
      {b.kind === "hero" && !secondary && b.destination !== "none" && (
        <Field
          title="Текст кнопки"
          value={s.cta}
          maxLength={48}
          onChange={(e) => patch({ cta: e.target.value }, "cta")}
        />
      )}
      {(b.kind === "button" || b.kind === "hero") && (
        <Destination b={b} edit={edit} s={s} />
      )}
      {((secondary && b.kind === "hero" && b.destination !== "none") ||
        b.kind === "lesson" ||
        b.kind === "course") && (
        <Field
          title="Текст кнопки"
          placeholder={defaultLabel}
          value={b.cta || ""}
          maxLength={48}
          onChange={(e) => edit({ cta: e.target.value }, "cta")}
        />
      )}
      {["hero", "photo", "feature"].includes(b.kind) &&
        images(b.kind === "hero" ? s.image : b.image, (value) =>
          b.kind === "hero" ? patch({ image: value }) : edit({ image: value }),
        )}
      {b.kind === "lesson" && <LessonInputs s={s} patch={patch} />}
      {b.kind === "course" && b.course && (
        <>
          <LessonInputs
            s={b.course}
            patch={(diff, key) =>
              edit({ course: { ...b.course!, ...diff } }, key)
            }
          />
          <p className="w-hint">
            Этот вариант отдельно появится в календаре записи. В CRM сохранится
            название занятия.
          </p>
        </>
      )}
      {b.kind === "game" && b.game && <GameFields game={b.game} edit={edit} />}
      <ItemList b={b} edit={edit} renderImage={images} />
      {b.kind === "contact" && (
        <>
          <p className="w-hint">
            Эти контакты видны на всех страницах. Укажите только способы связи,
            которые готовы показать ученикам.
          </p>
          {(Object.keys(channels) as Channel[]).map((key) => (
            <div className="ed-section" key={key}>
              <Field
                title={channels[key]}
                value={s.links[key]}
                maxLength={400}
                placeholder={
                  {
                    telegram: "@username",
                    max: "https://max.ru/u/…",
                    vk: "https://vk.com/…",
                  }[key]
                }
                onChange={(e) =>
                  patch({ links: { ...s.links, [key]: e.target.value } }, key)
                }
              />
              {s.links[key] && !messenger(key, s.links[key]) && (
                <span className="w-hint">Проверьте адрес профиля</span>
              )}
            </div>
          ))}
          <Field
            title="Публичная почта"
            value={s.publicEmail || ""}
            placeholder="teacher@example.invalid"
            maxLength={180}
            onChange={(e) => patch({ publicEmail: e.target.value }, "email")}
          />
          <Field
            title="Публичный телефон"
            value={s.publicPhone || ""}
            placeholder="+7 000 000-00-00"
            maxLength={32}
            onChange={(e) => patch({ publicPhone: e.target.value }, "phone")}
          />
          {!s.blocks.some((part) => part.kind === "lesson") && !s.booking && (
            <div className="ed-faq w-stack">
              <h3>Основное занятие</h3>
              <LessonInputs s={s} patch={patch} />
            </div>
          )}
          <div className="ed-faq w-stack">
            <h3>Заявки в CRM</h3>
            <p className="w-hint">
              Настройте и проверьте формы бесплатно. Для публикации с формами
              понадобится тариф с CRM.
            </p>
            <label className="w-check">
              <input
                type="checkbox"
                checked={!!s.inquiry}
                onChange={(e) => patch({ inquiry: e.target.checked })}
              />
              Заявка без выбора времени
            </label>
            {s.inquiry && (
              <>
                <Field
                  title="Название кнопки формы"
                  placeholder="Обсудить занятия"
                  maxLength={48}
                  value={s.inquiryLabel || ""}
                  onChange={(e) =>
                    patch({ inquiryLabel: e.target.value }, "inquiryLabel")
                  }
                />
                <p className="w-hint">
                  Ученик или родитель оставляет контакт. Сообщение появится в
                  разделе «Заявки», без брони времени.
                </p>
              </>
            )}
            <label className="w-check">
              <input
                type="checkbox"
                checked={s.booking}
                onChange={(e) => patch({ booking: e.target.checked })}
              />
              Показывать календарь
            </label>
            {s.booking && (
              <>
                <p className="w-hint">
                  Заявка займёт время на 30 минут. Подтвердите её в CRM.
                </p>
                <LessonInputs s={s} patch={patch} />
                <p className="w-hint">Часы и перерывы настраиваются в CRM.</p>
              </>
            )}
          </div>
        </>
      )}
      <SectionStyle b={b} edit={edit} />
      {!fixed && b.kind !== "lesson" && (
        <button
          type="button"
          className="w-button"
          disabled={parts.length >= maxBlocks}
          onClick={() => duplicate(b.id)}
        >
          <Copy />
          Дублировать блок
        </button>
      )}
      {!fixed && (
        <div className="w-flex wrap ed-faq">
          <button
            className="w-button"
            type="button"
            onClick={() => edit({ visible: !b.visible })}
          >
            {b.visible ? <EyeOff /> : <Eye />}
            {b.visible ? "Скрыть" : "Показать"}
          </button>
          <button
            className="w-button danger"
            type="button"
            onClick={() => {
              patch({ blocks: parts.filter((v) => v.id !== b.id) });
              select("");
            }}
          >
            <Trash2 />
            Удалить
          </button>
        </div>
      )}
    </div>
  );
}
function LessonInputs({
  s,
  patch,
}: {
  s: Pick<Site, "minutes" | "price" | "format">;
  patch: (
    diff: Partial<Pick<Site, "minutes" | "price" | "format">>,
    key?: string,
  ) => void;
}) {
  return (
    <>
      <label className="w-label">
        Формат
        <select
          value={s.format}
          onChange={(e) => patch({ format: e.target.value as Site["format"] })}
          className="w-input"
        >
          {formats.map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      </label>
      <div className="w-row">
        <Field
          type="number"
          title="Ставка, ₽/час"
          min={1}
          max={100000}
          value={s.price || ""}
          onChange={(e) =>
            patch(
              {
                price: Math.max(
                  0,
                  Math.min(100000, Math.round(+e.target.value)),
                ),
              },
              "price",
            )
          }
        />
        <Field
          type="number"
          title="Длина, мин"
          min={15}
          max={240}
          value={s.minutes || ""}
          onChange={(e) =>
            patch(
              {
                minutes: Math.max(
                  0,
                  Math.min(240, Math.round(+e.target.value)),
                ),
              },
              "minutes",
            )
          }
        />
      </div>
      <p className="w-hint">
        {money(cost(s.price * 100, s.minutes))} за занятие. Условия применятся к
        новым урокам после публикации.
      </p>
    </>
  );
}
