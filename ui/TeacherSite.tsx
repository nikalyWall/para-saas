"use client";
import GlassButton from "@/components/liquid-glass/glass-button";
import {
  type CSSProperties,
  type ReactNode,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  ArrowDown,
  ArrowUpRight,
  ArrowUp,
  CalendarDays,
  ChevronDown,
  Copy,
  Menu,
  MoveRight,
  Pencil,
  Plus,
  Send,
  ArrowRight,
  GraduationCap,
  Gamepad2,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  blockTitles,
  contactLinks,
  externalLink,
  homeId,
  lessonOptions,
  maxBlocks,
  pagePath,
  pageView,
  palette,
  lessonLabel,
  type Site,
  type SitePage,
  type Block,
} from "../lib/site";
import { DocLink } from "./Documents";
import { cost, money } from "../lib/shared";
import { SiteArt } from "./SiteArt";
import { Inquiry } from "./Inquiry";
import { Booking } from "./Booking";
import { teacherPhotos } from "../lib/teacher-photos";
import { TrialGame } from "./TrialGame";
import { CoverDetail } from "./CoverDetail";
import "./teacher-site.css";
import "./teacher-series.css";
import "./games.css";

type Props = {
  site: Site;
  pageId?: string;
  mode?: "live" | "edit" | "preview" | "static";
  selected?: string;
  onSelect?: (id: string, inline?: boolean) => void;
  onMove?: (id: string, delta: number) => void;
  onDuplicate?: (id: string) => void;
  onInsert?: (id: string) => void;
  onText?: (id: string, field: "title" | "text", value: string) => void;
  onNavigate?: (id: string) => void;
  full?: boolean;
  revision?: number;
  thumbnail?: boolean;
  sampleContact?: ReactNode;
};

// With pre-wrap, the browser holds the caret after the last line using a
// trailing newline (Chromium) or <br> (WebKit). innerText includes both.
function inlineValue(el: HTMLSpanElement) {
  return el.innerText.replace(/\n$/, "");
}

function setInlineValue(el: HTMLSpanElement, value: string) {
  el.textContent = value.endsWith("\n") ? value + "\n" : value;
}

// Only the browser owns the editable text node while the caret is inside it.
function InlineText({
  value,
  placeholder,
  label,
  update,
  select,
  limit,
  multiline,
}: {
  value: string;
  placeholder: string;
  label: string;
  update: (text: string) => void;
  select: (inline: boolean) => void;
  limit: number;
  multiline: boolean;
}) {
  const node = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = node.current;
    if (el && inlineValue(el) !== value) setInlineValue(el, value);
  }, [value]);
  return (
    <span
      ref={node}
      className="t-write"
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      role="textbox"
      aria-label={label}
      aria-multiline={multiline}
      data-empty={!value}
      data-placeholder={placeholder}
      onPointerDown={(e) => {
        if (matchMedia("(max-width:880px)").matches) {
          e.preventDefault();
          select(false);
        }
      }}
      onFocus={() => select(true)}
      onKeyDown={(e) => {
        if (
          e.key === "Escape" ||
          (!multiline && e.key === "Enter" && !e.nativeEvent.isComposing)
        ) {
          e.preventDefault();
          e.stopPropagation();
          e.currentTarget.blur();
        }
      }}
      onInput={(e) => {
        const el = e.currentTarget;
        const raw = inlineValue(el);
        const next = (multiline ? raw : raw.replace(/[\r\n]+/g, " ")).slice(
          0,
          limit,
        );
        if (next !== raw) {
          setInlineValue(el, next);
          if (el.firstChild)
            window.getSelection()?.collapse(el.firstChild, next.length);
        }
        update(next);
      }}
      onBlur={(e) => {
        if (!inlineValue(e.currentTarget).trim()) update("");
      }}
    />
  );
}

function Gallery({
  block,
  interactive,
}: {
  block: Block;
  interactive: boolean;
}) {
  const [index, show] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const item = block.items[index];
  const move = (delta: number) =>
    show((index + delta + block.items.length) % block.items.length);
  return (
    <>
      <div className="t-gallery">
        {block.items.map((row, i) => {
          const photo = <SiteArt image={row.image || "none"} alt={row.title} />;
          return (
            <figure key={i}>
              {interactive ? (
                <button
                  type="button"
                  aria-label={"Увеличить фото " + (i + 1)}
                  onClick={() => {
                    show(i);
                    dialog.current?.showModal();
                  }}
                >
                  {photo}
                </button>
              ) : (
                photo
              )}
              {row.title && <figcaption>{row.title}</figcaption>}
            </figure>
          );
        })}
      </div>
      {interactive && item && (
        <dialog
          className="t-lightbox"
          ref={dialog}
          aria-label="Просмотр галереи"
          onClick={(e) => {
            if (e.target === dialog.current) dialog.current?.close();
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") move(-1);
            if (e.key === "ArrowRight") move(1);
            e.stopPropagation();
          }}
        >
          <button
            type="button"
            aria-label="Закрыть фото"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
          <figure>
            <SiteArt image={item.image || "none"} alt={item.title} />
            <figcaption>{item.title}</figcaption>
          </figure>
          {block.items.length > 1 && (
            <div>
              <button
                type="button"
                aria-label="Предыдущее фото"
                onClick={() => move(-1)}
              >
                <ChevronLeft />
              </button>
              {index + 1} / {block.items.length}
              <button
                type="button"
                aria-label="Следующее фото"
                onClick={() => move(1)}
              >
                <ChevronRight />
              </button>
            </div>
          )}
        </dialog>
      )}
    </>
  );
}

export function TeacherSite({
  site,
  pageId = homeId,
  mode = "live",
  selected,
  onSelect,
  onMove,
  onDuplicate,
  onInsert,
  onText,
  onNavigate,
  full,
  revision,
  thumbnail,
  sampleContact,
}: Props) {
  const edit = mode === "edit",
    live = mode === "live",
    portable = mode === "static";
  const root = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDetailsElement>(null);
  const [request, setRequest] = useState<{ id: string }>();
  const current = site.pages?.find((p) => p.id === pageId);
  const s = pageView(site, current);
  const pages = site.pages?.filter((p) => p.visible) || [];
  const blocks = s.blocks.filter((b) => b.visible);
  const { paper, ink, accent, inverse, link, dark } = palette(s);
  const vars = {
    "--sheet-base": paper,
    "--type-base": ink,
    "--sheet": paper,
    "--type": ink,
    "--highlight": accent,
    "--inverse": inverse,
    "--link": link,
    "--corner":
      s.shape === "square" ? "0px" : s.shape === "soft" ? "12px" : "100px",
    "--scale": s.scale === "large" ? 1.13 : s.scale === "small" ? 0.86 : 1,
  } as CSSProperties;
  const links = contactLinks(s);
  const first = links[0];
  const initial =
    s.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0])
      .join("")
      .toUpperCase() || "А";
  const target = blocks.find((b) => b.kind === "contact");
  const cover = s.image !== "none";
  const trial = blocks.find((b) => b.kind === "game" && b.game);
  const photo = teacherPhotos[s.image as keyof typeof teacherPhotos];
  const hero = blocks[0];
  const look =
    !current &&
    s.align === "split" &&
    (!hero?.layout || hero.layout === "default") &&
    !hero?.crop &&
    (photo || s.image.startsWith("pic:"))
      ? s.look
      : undefined;
  const canTry = !!trial && hero?.destination !== "block:" + trial.id;
  const trialLabel = (
    <>
      <Gamepad2 />
      Пробное задание
    </>
  );
  function jump(id?: string) {
    if (!id) return;
    if (menu.current) menu.current.open = false;
    if (edit) {
      onSelect?.(id);
      return;
    }
    const el = Array.from(
      root.current?.querySelectorAll<HTMLElement>("[data-part]") || [],
    ).find((e) => e.dataset.part === id);
    el?.scrollIntoView({
      block: "start",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  function pageLink(
    page: SitePage | undefined,
    label: ReactNode,
    className = "",
  ) {
    const id = page?.id || homeId;
    const href = portable
      ? (page ? "page-" + page.slug : "index") + ".html"
      : pagePath(site, page);
    const props = {
      className,
      "aria-current": id === pageId ? ("page" as const) : undefined,
    };
    return live || portable ? (
      <a key={id} href={href} {...props}>
        {label}
      </a>
    ) : (
      <button
        key={id}
        type="button"
        {...props}
        onClick={() => {
          if (menu.current) menu.current.open = false;
          onNavigate?.(id);
        }}
      >
        {label}
      </button>
    );
  }
  function anchor(b: Block, label: string) {
    return portable ? (
      <a key={b.id} href={"#part-" + b.id}>
        {label}
      </a>
    ) : (
      <button type="button" key={b.id} onClick={() => jump(b.id)}>
        {label}
      </button>
    );
  }
  function navigation() {
    const items: ReactNode[] =
      pages.length || current
        ? [
            pageLink(undefined, "Главная"),
            ...pages.map((p) => pageLink(p, p.title || "Страница")),
          ]
        : blocks
            .filter((v) => ["about", "lesson", "faq"].includes(v.kind))
            .slice(0, 2)
            .map((v) =>
              anchor(v, v.kind === "lesson" ? "Занятия" : blockTitles[v.kind]),
            );
    if (target) items.push(anchor(target, "Запись"));
    if (live && full)
      items.push(
        <a key="portal" href="/cabinet/learn">
          Кабинет <ArrowUpRight />
        </a>,
      );
    return (
      <div
        className="t-top"
        data-many={
          items.length > 4 || pages.reduce((n, p) => n + p.title.length, 0) > 38
        }
      >
        {pageLink(
          undefined,
          <>
            <span>{initial}</span>
            {s.name || "Ваше имя"}
          </>,
          "t-sign",
        )}
        <nav className="t-navigation" aria-label="Разделы сайта">
          {items}
        </nav>
        <details className="t-menu" ref={menu}>
          <summary aria-label="Меню страниц">
            <Menu />
          </summary>
          <nav aria-label="Навигация по сайту">{items}</nav>
        </details>
      </div>
    );
  }
  function cta(b: Block) {
    const button = (element: React.ReactElement) =>
      s.theme === "glass" && !portable && !thumbnail && b.kind === "hero" ? (
        <GlassButton asChild material="tinted" pull={false}>
          {element}
        </GlassButton>
      ) : (
        element
      );
    const to = b.destination ?? "contact";
    const title =
      b.kind === "button"
        ? b.title
        : b.kind === "hero" && !current
          ? s.cta
          : b.cta?.trim() || lessonLabel(site);
    if (to === "none") return null;
    if (to.startsWith("block:")) {
      const id = to.slice(6);
      if (!blocks.some((part) => part.id === id && id !== b.id))
        return <span className="t-primary">Выберите блок</span>;
      if (live || portable)
        return (
          <a className="t-primary" href={"#part-" + id}>
            {title}
            <ArrowDown />
          </a>
        );
      return (
        <button
          type="button"
          className="t-primary"
          onClick={() => (edit ? onSelect?.(b.id) : jump(id))}
        >
          {title}
          <ArrowDown />
        </button>
      );
    }
    if (to.startsWith("page:")) {
      const id = to.slice(5);
      const page = pages.find((p) => p.id === id);
      if (page || id === homeId)
        return pageLink(
          page,
          <>
            {title}
            <ArrowRight />
          </>,
          "t-primary",
        );
      return <span className="t-primary">Выберите страницу</span>;
    }
    const url =
      to === "contact"
        ? !s.booking && !s.inquiry && links.length === 1
          ? first.url
          : ""
        : externalLink(to);
    if (url && !edit)
      return button(
        <a className="t-primary" href={url} target="_blank" rel="noreferrer">
          {title}
          <ArrowUpRight />
        </a>,
      );
    if (portable)
      return (
        <a className="t-primary" href={"#part-" + target?.id}>
          {title}
          <MoveRight />
        </a>
      );
    return button(
      <button
        type="button"
        className="t-primary"
        onClick={() => {
          if (edit) {
            onSelect?.(b.id);
            return;
          }
          if (to !== "contact") return;
          if (
            (live || mode === "preview") &&
            (s.booking || s.inquiry) &&
            (b.kind === "course" || b.kind === "lesson")
          ) {
            setRequest({
              id: b.kind === "course" ? pageId + ":" + b.id : "main",
            });
            requestAnimationFrame(() =>
              requestAnimationFrame(() => jump(target?.id)),
            );
          } else jump(target?.id);
        }}
      >
        {title || "Записаться"}
        <MoveRight />
      </button>,
    );
  }
  function content(b: Block) {
    const inline = (field: "title" | "text", placeholder = "") =>
      edit && onText ? (
        <InlineText
          value={b[field]}
          label={
            (field === "title" ? "Заголовок" : "Текст") +
            " на странице · " +
            blockTitles[b.kind]
          }
          placeholder={placeholder}
          select={(inline) => onSelect?.(b.id, inline)}
          update={(v) => onText(b.id, field, v)}
          limit={field === "text" ? 2400 : b.kind === "course" ? 80 : 140}
          multiline={field === "text"}
        />
      ) : (
        b[field] || placeholder
      );
    const title = inline("title", "Заголовок");
    const text = (b.text || edit) && (
      <p>{inline("text", edit ? "Добавить текст" : "")}</p>
    );
    switch (b.kind) {
      case "hero":
        return (
          <>
            {navigation()}
            <div
              className="t-hero"
              data-layout={
                !cover
                  ? "text"
                  : b.layout === "center"
                    ? "center"
                    : b.layout === "reverse"
                      ? "split"
                      : s.align
              }
            >
              <div className="t-copy">
                <div className="t-subject">
                  {s.subject || "Ваш предмет"}
                  <i />
                  {s.format}
                </div>
                <h1>{title}</h1>
                {text}
                {canTry && trial ? (
                  <div className="t-hero-links">
                    {cta(b)}
                    {portable ? (
                      <a className="t-try" href={"#part-" + trial.id}>
                        {trialLabel}
                      </a>
                    ) : (
                      <button
                        className="t-try"
                        type="button"
                        onClick={() => jump(trial.id)}
                      >
                        {trialLabel}
                      </button>
                    )}
                  </div>
                ) : (
                  cta(b)
                )}
              </div>
              {cover && (
                <div
                  className="t-art"
                  data-photo={
                    !!photo ||
                    s.image.startsWith("pic:") ||
                    ["clay", "wheel", "blue"].includes(s.image)
                  }
                >
                  <SiteArt
                    image={s.image}
                    alt={b.alt || photo?.label || s.name}
                    priority={!thumbnail}
                  />
                  {look && photo && <CoverDetail look={look} />}
                </div>
              )}
            </div>
          </>
        );
      case "game": {
        if (!b.game) return null;
        const activity = { game: b.game, contact: target?.id ?? "" };
        return (
          <div className="t-exercise">
            <div className="t-game-copy">
              <div className="t-subject">
                <Gamepad2 /> Пробное задание
              </div>
              <h2>{title}</h2>
              {text}
            </div>
            <div
              className="t-game-host"
              data-activity={portable ? JSON.stringify(activity) : undefined}
            >
              <TrialGame
                key={JSON.stringify(b.game)}
                {...activity}
                onContact={
                  portable || !target ? undefined : () => jump(target.id)
                }
              />
            </div>
          </div>
        );
      }
      case "about":
      case "text":
        return (
          <div className="t-two">
            <h2>{title}</h2>
            <div>{text}</div>
          </div>
        );
      case "course":
      case "lesson": {
        const lesson = b.course || s;
        return (
          <div className="t-lesson">
            <div>
              <h2>{title}</h2>
              {text}
            </div>
            <div className="t-fee">
              <strong>{money(cost(lesson.price * 100, lesson.minutes))}</strong>
              <span>
                {lesson.minutes} мин · {lesson.format}
              </span>
              {cta(b)}
            </div>
          </div>
        );
      }
      case "quote":
        return (
          <figure className="t-quote">
            <blockquote>«{inline("text", "Добавьте текст отзыва")}»</blockquote>
            <figcaption>{inline("title", "Автор отзыва")}</figcaption>
          </figure>
        );
      case "faq":
        return (
          <div className="t-two">
            <h2>{title}</h2>
            <div>
              {b.items.map((row, i) => (
                <details key={i}>
                  <summary>
                    {row.title}
                    <ChevronDown />
                  </summary>
                  <p>{row.text}</p>
                </details>
              ))}
            </div>
          </div>
        );
      case "photo":
        return (
          <figure className="t-figure">
            <SiteArt image={b.image} alt={b.alt || b.title} />
            {b.title && <figcaption>{inline("title")}</figcaption>}
          </figure>
        );
      case "feature":
        return (
          <div className="t-feature">
            <SiteArt image={b.image} alt={b.alt || b.title} />
            <div>
              <h2>{title}</h2>
              {text}
            </div>
          </div>
        );
      case "gallery":
        return (
          <>
            <h2>{title}</h2>
            <Gallery block={b} interactive={live || mode === "preview"} />
          </>
        );
      case "cards":
      case "stats":
      case "steps":
      case "education":
        return (
          <>
            <h2>{title}</h2>
            <div className={"t-items t-" + b.kind}>
              {b.items.map((row, i) => (
                <div key={i}>
                  {b.kind === "steps" && <span>{i + 1}</span>}
                  {b.kind === "education" && <GraduationCap />}
                  <div>
                    <h3>{row.title || "Заголовок"}</h3>
                    <p>{row.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </>
        );
      case "button":
        return <div className="t-action">{cta(b)}</div>;
      case "contact":
        return (
          <div className="t-end">
            <h2>{title}</h2>
            {text}
            {sampleContact}
            {s.booking &&
              (live || mode === "preview" ? (
                <Booking
                  slug={s.slug}
                  name={s.name}
                  lessons={lessonOptions(site)}
                  request={request}
                  preview={!live}
                />
              ) : (
                <div className="t-book-sample">
                  <CalendarDays /> Выбрать время занятия
                </div>
              ))}
            {s.inquiry &&
              !portable &&
              (edit ? (
                <div className="t-book-sample">
                  <Send />
                  {s.inquiryLabel || "Обсудить занятия"}
                </div>
              ) : (
                <Inquiry
                  slug={s.slug}
                  revision={live ? revision : undefined}
                  label={s.inquiryLabel}
                  lessons={lessonOptions(site)}
                  request={s.booking ? undefined : request}
                />
              ))}
            <div className="t-contacts">
              {links.map(({ key, label, url }) =>
                !edit ? (
                  <a
                    className="t-primary"
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    key={key}
                  >
                    {label}
                    <ArrowUpRight />
                  </a>
                ) : (
                  <span className="t-primary" key={key}>
                    {label}
                    <ArrowUpRight />
                  </span>
                ),
              )}
              {!links.length && !s.booking && !s.inquiry && edit && (
                <button
                  type="button"
                  className="t-primary"
                  onClick={() => onSelect?.(b.id)}
                >
                  <Send /> Добавить способ связи
                </button>
              )}
            </div>
          </div>
        );
    }
  }
  return (
    <div
      ref={root}
      className="teacher-page"
      style={vars}
      data-cover={look}
      data-portrait={s.image.startsWith("pic:")}
      data-series={s.look}
      data-theme={s.theme}
      data-dark={dark}
      data-font={s.font}
      data-mode={mode}
    >
      <div className="t-inner" key={mode}>
        {(thumbnail ? blocks.slice(0, 1) : blocks).map((b) => {
          const i = s.blocks.findIndex((z) => z.id === b.id);
          const fixed = i === 0 || i === s.blocks.length - 1;
          return (
            <section
              className="t-part"
              key={b.id}
              data-part={b.id}
              id={thumbnail ? undefined : "part-" + b.id}
              data-kind={b.kind}
              data-tone={b.tone}
              data-layout={b.layout}
              data-space={b.spacing}
              data-crop={b.crop}
              data-picked={edit && selected === b.id}
              onClick={
                edit
                  ? (e) => {
                      if (
                        !(e.target as HTMLElement).closest(
                          "a,button,summary,[contenteditable]",
                        )
                      )
                        onSelect?.(b.id);
                    }
                  : undefined
              }
            >
              {edit && (
                <div className="t-edit">
                  <button
                    type="button"
                    onClick={() => onSelect?.(b.id)}
                    aria-label={"Изменить блок «" + blockTitles[b.kind] + "»"}
                  >
                    <Pencil />
                    {blockTitles[b.kind]}
                  </button>
                  {i > 1 && !fixed && (
                    <button
                      aria-label="Поднять блок"
                      type="button"
                      onClick={() => onMove?.(b.id, -1)}
                    >
                      <ArrowUp />
                    </button>
                  )}
                  {i < s.blocks.length - 2 && !fixed && (
                    <button
                      aria-label="Опустить блок"
                      type="button"
                      onClick={() => onMove?.(b.id, 1)}
                    >
                      <ArrowDown />
                    </button>
                  )}
                  {!fixed &&
                    b.kind !== "lesson" &&
                    s.blocks.length < maxBlocks && (
                      <button
                        type="button"
                        aria-label="Сделать копию блока"
                        onClick={() => onDuplicate?.(b.id)}
                      >
                        <Copy />
                      </button>
                    )}
                </div>
              )}
              {content(b)}
              {edit && b.kind !== "contact" && s.blocks.length < maxBlocks && (
                <button
                  type="button"
                  className="t-insert"
                  onClick={() => onInsert?.(b.id)}
                  aria-label={
                    "Вставить блок после «" + blockTitles[b.kind] + "»"
                  }
                >
                  <Plus />
                </button>
              )}
            </section>
          );
        })}
        {!thumbnail && (
          <footer className="t-bottom">
            <span>© {s.name}</span>
            {live && <DocLink id="privacy">Обработка данных</DocLink>}
            {live && full && <a href="/cabinet/learn">Войти в кабинет</a>}
            {live ? (
              <a href="/">
                <img src="/mark.svg" alt="" />
                Сделано в «Паре»
              </a>
            ) : (
              <span>Сделано в «Паре»</span>
            )}
          </footer>
        )}
      </div>
    </div>
  );
}
