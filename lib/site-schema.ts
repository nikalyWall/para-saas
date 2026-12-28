import { games, maxCards, type Activity } from "./activities";
import { coverLooks } from "./covers";
import {
  art,
  blockTitles,
  homeId,
  maxBlocks,
  maxPages,
  maxDraftBytes,
  templates,
  type Site,
  type SitePage,
  type Block,
  type SEO,
} from "./site";
import { formats } from "./shared";
import {
  roleModules,
  moduleLabels,
  symbols,
  brandColors,
  type AppDesign,
  type AppRole,
} from "./app-design";

export class DraftError extends Error {}
function requireField(
  test: unknown,
  message = "Проверьте параметры страницы",
): asserts test {
  if (!test) throw new DraftError(message);
}
function record(v: unknown): Record<string, unknown> {
  requireField(
    v && typeof v === "object" && !Array.isArray(v),
    "Проверьте структуру черновика",
  );
  return v as Record<string, unknown>;
}
function text(value: unknown, n: number) {
  requireField(
    typeof value === "string" && value.length <= n && !value.includes("\u0000"),
    "Проверьте текст поля, максимум " + n + " символов",
  );
  return value.trim();
}
function id(v: unknown) {
  const value = text(v, 48);
  requireField(
    /^[a-zA-Z0-9_-]+$/.test(value),
    "Неверный идентификатор блока или страницы",
  );
  return value;
}
function option<const T extends readonly string[]>(
  value: unknown,
  choices: T,
): T[number] {
  requireField(typeof value === "string" && choices.includes(value));
  return value;
}
function key<T extends object>(value: unknown, options: T): keyof T {
  requireField(typeof value === "string" && Object.hasOwn(options, value));
  return value as keyof T;
}
function numberIn(value: unknown, max: number) {
  requireField(
    typeof value === "number" &&
      Number.isInteger(value) &&
      value >= 0 &&
      value <= max,
    "Введите целое число от 0 до " + max,
  );
  return value;
}
function color(v: unknown) {
  const hex = text(v, 7);
  requireField(/^#[0-9a-f]{6}$/i.test(hex), "Проверьте код цвета");
  return hex;
}
function picture(v: unknown) {
  const value = text(v, 48);
  requireField(
    Object.hasOwn(art, value) ||
      /^pic:[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(value),
    "Укажите изображение из библиотеки",
  );
  return value;
}
function lesson(input: unknown) {
  const x = record(input);
  return {
    price: numberIn(x.price, 100000),
    minutes: numberIn(x.minutes, 240),
    format: option(x.format, formats as Site["format"][]),
  };
}
function seo(input: unknown): SEO {
  const x = record(input);
  return { title: text(x.title, 100), description: text(x.description, 240) };
}
function readGame(input: unknown): Activity {
  const g = record(input),
    kind = key(g.kind, games);
  requireField(
    Array.isArray(g.cards) && g.cards.length <= maxCards(kind),
    "Слишком много карточек в мини-игре",
  );
  const fixed = kind === "balance" || kind === "route";
  requireField(!fixed || g.cards.length === 0, "У этой игры нет карточек");
  return {
    kind,
    ...(fixed && { level: option(g.level ?? "first", ["first", "second"]) }),
    cards: g.cards.map((entry) => {
      const c = record(entry);
      const front = text(c.front, 180),
        back = text(c.back, 240);
      if (kind !== "quiz") return { front, back };
      requireField(
        Array.isArray(c.other) && c.other.length === 2,
        "Проверьте варианты ответа",
      );
      return {
        front,
        back,
        other: [text(c.other[0], 240), text(c.other[1], 240)] as [
          string,
          string,
        ],
        hint: text(c.hint ?? "", 300),
      };
    }),
  };
}
function readBlock(value: unknown): Block {
  const b = record(value);
  const kind = key(b.kind, blockTitles);
  requireField(
    Array.isArray(b.items) && b.items.length <= 10,
    "В блоке может быть до 10 элементов",
  );
  const items = [
    "faq",
    "cards",
    "steps",
    "stats",
    "education",
    "gallery",
  ].includes(kind)
    ? b.items.map((raw) => {
        const item = record(raw);
        return {
          title: text(item.title, 180),
          text: kind === "gallery" ? "" : text(item.text, 1000),
          ...(kind === "gallery" && { image: picture(item.image) }),
        };
      })
    : [];
  return {
    id: id(b.id),
    kind,
    visible: b.visible === true,
    title: text(b.title, kind === "course" ? 80 : 140),
    text: text(b.text, 2400),
    image: picture(b.image),
    items,
    ...(b.tone !== undefined && {
      tone: option(b.tone, ["base", "wash", "contrast"]),
    }),
    ...(b.spacing !== undefined && {
      spacing: option(b.spacing, ["tight", "normal", "airy"]),
    }),
    ...(b.layout !== undefined && {
      layout: option(b.layout, ["default", "center", "reverse"]),
    }),
    ...(b.crop !== undefined && {
      crop: option(b.crop, ["fit", "fill", "round"]),
    }),
    ...(b.alt !== undefined && { alt: text(b.alt, 180) }),
    ...(["hero", "lesson", "course"].includes(kind) &&
      b.cta !== undefined && { cta: text(b.cta, 48) }),
    ...(kind === "course" && { course: lesson(b.course) }),
    ...(kind === "game" && { game: readGame(b.game) }),
    ...((kind === "hero" || kind === "button") &&
      b.destination !== undefined && { destination: text(b.destination, 600) }),
  };
}
function readBlocks(x: unknown) {
  requireField(
    Array.isArray(x) && x.length >= 2 && x.length <= maxBlocks,
    "На странице должно быть от 2 до " + maxBlocks + " блоков",
  );
  const blocks = x.map(readBlock);
  requireField(
    new Set(blocks.map((b) => b.id)).size === blocks.length,
    "Идентификаторы блоков должны различаться",
  );
  requireField(
    blocks[0].kind === "hero" &&
      blocks.at(-1)?.kind === "contact" &&
      blocks[0].visible &&
      blocks.at(-1)?.visible,
    "Сохраните обложку в начале и запись в конце",
  );
  for (const kind of ["hero", "contact", "lesson"])
    requireField(
      blocks.filter((b) => b.kind === kind).length <= 1,
      "Блоки страницы повторяются",
    );
  return blocks;
}
function readPages(input: unknown): SitePage[] {
  requireField(
    Array.isArray(input) && input.length < maxPages,
    "На сайте может быть до " + maxPages + " страниц",
  );
  const ids = new Set([homeId]);
  return input.map((value) => {
    const p = record(value);
    const pageId = id(p.id);
    requireField(!ids.has(pageId), "Идентификаторы страниц должны различаться");
    ids.add(pageId);
    return {
      id: pageId,
      title: text(p.title, 42),
      slug: text(p.slug, 40),
      visible: p.visible === true,
      blocks: readBlocks(p.blocks),
      ...(p.seo !== undefined && { seo: seo(p.seo) }),
    };
  });
}

function readApp(value: unknown): AppDesign {
  const a = record(value),
    screens = record(a.screens);
  const screen = (role: AppRole) => {
    const raw = record(screens[role]);
    requireField(
      Array.isArray(raw.sections) &&
        (raw.sections.length === roleModules[role].length ||
          (role === "teacher" && raw.sections.length === 6)),
      "Проверьте разделы приложения",
    );
    const sections = raw.sections.map((value) => {
      const item = record(value);
      if (item.id === "balance" && role !== "teacher")
        return {
          id: "classroom" as const,
          label: moduleLabels.classroom,
          visible: item.visible === true,
        };
      return {
        id: option(item.id, roleModules[role]),
        label: text(item.label, 32),
        visible: item.visible === true,
      };
    });
    requireField(
      new Set(sections.map((s) => s.id)).size === sections.length,
      "Разделы в кабинете должны различаться",
    );
    if (role === "teacher" && sections.length === 6) {
      for (const id of ["classroom", "homework", "materials"] as const)
        sections.push({ id, label: moduleLabels[id], visible: true });
      requireField(
        new Set(sections.map((s) => s.id)).size === sections.length,
        "Проверьте разделы приложения",
      );
    }
    return {
      heading: text(raw.heading, 65),
      message: text(raw.message, 200),
      sections,
    };
  };
  return {
    enabled: a.enabled === true,
    name: text(a.name, 45),
    shortName: text(a.shortName, 14),
    color: option(a.color, brandColors),
    symbol: key(a.symbol, symbols),
    theme: option(a.theme, ["light", "warm", "dark"]),
    shape: option(a.shape, ["soft", "round", "square"]),
    layout: option(a.layout, ["grid", "list"]),
    materials: text(a.materials, 600),
    screens: {
      teacher: screen("teacher"),
      student: screen("student"),
      parent: screen("parent"),
    },
  };
}
// Keep the wire format additive so existing single-page drafts and releases remain usable.
export function readSite(input: unknown): Site {
  const x = record(input),
    links = record(x.links);
  requireField(
    new TextEncoder().encode(JSON.stringify(x)).length <= maxDraftBytes,
    "Черновик больше 1,5 МБ. Уменьшите объём текста.",
  );
  return {
    name: text(x.name, 65),
    slug: text(x.slug, 40),
    subject: text(x.subject, 80),
    cta: text(x.cta, 48),
    links: {
      telegram: text(links.telegram, 400),
      vk: text(links.vk, 400),
      max: text(links.max, 400),
    },
    image: picture(x.image),
    blocks: readBlocks(x.blocks),
    theme: key(x.theme, templates),
    ...(x.look !== undefined && { look: key(x.look, coverLooks) }),
    font: option(x.font, ["book", "sans", "mono"]),
    color: option(x.color, ["auto", "pine", "cherry", "cobalt"]),
    align: option(x.align, ["split", "center"]),
    ...lesson(x),
    booking: x.booking === true,
    ...(x.pages !== undefined && { pages: readPages(x.pages) }),
    ...(x.app !== undefined && { app: readApp(x.app) }),
    ...(x.seo !== undefined && { seo: seo(x.seo) }),
    ...(x.inquiry !== undefined && { inquiry: x.inquiry === true }),
    ...(x.inquiryLabel !== undefined && {
      inquiryLabel: text(x.inquiryLabel, 48),
    }),
    ...(x.publicEmail !== undefined && {
      publicEmail: text(x.publicEmail, 180),
    }),
    ...(x.publicPhone !== undefined && {
      publicPhone: text(x.publicPhone, 32),
    }),
    ...(x.background !== undefined && { background: color(x.background) }),
    ...(x.accent !== undefined && { accent: color(x.accent) }),
    ...(x.shape !== undefined && {
      shape: option(x.shape, ["pill", "soft", "square"]),
    }),
    ...(x.scale !== undefined && {
      scale: option(x.scale, ["small", "normal", "large"]),
    }),
  };
}
