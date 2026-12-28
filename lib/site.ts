import { makeChallenge, activityIssue, type Activity } from "./activities";
import { teacherPhotos } from "./teacher-photos";
import type { CoverLook } from "./covers";
import type { Plan } from "./plans";
import { appRoles, roleNames, type AppDesign } from "./app-design";
export const templates = {
  paper: {
    name: "Тетрадь",
    label: "Тёплая бумага",
    paper: "#f7f5eb",
    ink: "#193e33",
    accent: "#235b49",
    image: "reading",
    font: "book",
  },
  glass: {
    name: "Стекло",
    label: "Тёмный графит",
    paper: "#15161a",
    ink: "#f2f3f6",
    accent: "#b0cffc",
    image: "optics",
    font: "sans",
  },
  atlas: {
    name: "Атлас",
    label: "Синий атлас",
    paper: "#e9f0fd",
    ink: "#142744",
    accent: "#1a44ba",
    image: "algebra",
    font: "sans",
  },
  bloom: {
    name: "Сад",
    label: "Цветущий сад",
    paper: "#fbefe8",
    ink: "#502a35",
    accent: "#89334f",
    image: "primary",
    font: "book",
  },
  studio: {
    name: "Чернила",
    label: "Ультрамарин",
    paper: "#f6f7fb",
    ink: "#141621",
    accent: "#2738cd",
    image: "russian",
    font: "sans",
  },
  linen: {
    name: "Лён",
    label: "Керамика",
    paper: "#faf6f0",
    ink: "#32291e",
    accent: "#8e4124",
    image: "pottery",
    font: "book",
  },
} as const;
export const art = {
  ...teacherPhotos,
  study: { src: "/study.svg", label: "Учёба" },
  kitten: { pose: "curious", label: "Котёнок" },
  happy: { pose: "happy", label: "Котёнок машет лапой" },
  geometry: { src: "/geometry.svg", label: "Геометрия" },
  bloom: { src: "/bloom.webp", label: "Цветы" },
  cat: { pose: "reading", label: "Чтение" },
  pencils: { src: "/pencils.webp", label: "Карандаши" },
  clay: { src: "/studio/clay.webp", label: "Керамика" },
  wheel: { src: "/studio/wheel.webp", label: "Мастерская" },
  blue: { src: "/studio/blue.webp", label: "Натюрморт" },
  none: { src: "", label: "Без картинки" },
} as const;
export const blockTitles = {
  hero: "Обложка",
  about: "О себе",
  lesson: "Занятия и цена",
  faq: "Вопросы",
  quote: "Отзыв",
  text: "Текст",
  photo: "Иллюстрация",
  game: "Мини-игра",
  cards: "Направления",
  steps: "Программа",
  stats: "В цифрах",
  gallery: "Галерея",
  feature: "Фото и текст",
  button: "Кнопка",
  education: "Образование",
  course: "Ещё одно занятие",
  contact: "Запись",
} as const;
export const channels = {
  telegram: "Telegram",
  max: "MAX",
  vk: "ВКонтакте",
} as const;
export type BlockKind = keyof typeof blockTitles;
export type Block = {
  game?: Activity;
  id: string;
  kind: BlockKind;
  visible: boolean;
  title: string;
  text: string;
  image: keyof typeof art | string;
  items: { title: string; text: string; image?: string }[];
  tone?: "base" | "wash" | "contrast";
  spacing?: "tight" | "normal" | "airy";
  layout?: "default" | "center" | "reverse";
  destination?: string;
  cta?: string;
  alt?: string;
  course?: { price: number; minutes: number; format: Site["format"] };
  crop?: "fit" | "fill" | "round";
};
export type Channel = keyof typeof channels;
export type Theme = keyof typeof templates;
export type SEO = { title: string; description: string };
export type SitePage = {
  id: string;
  slug: string;
  title: string;
  visible: boolean;
  blocks: Block[];
  seo?: SEO;
};
export const maxPages = 12;
export const maxBlocks = 32;
export const maxDraftBytes = 1500 * 1024;
export const homeId = "home";
export type Site = {
  look?: CoverLook;
  app?: AppDesign;
  pages?: SitePage[];
  seo?: SEO;
  inquiry?: boolean;
  inquiryLabel?: string;
  publicEmail?: string;
  publicPhone?: string;
  background?: string;
  accent?: string;
  shape?: "pill" | "soft" | "square";
  scale?: "small" | "normal" | "large";
  name: string;
  subject: string;
  slug: string;
  image: string;
  theme: Theme;
  font: "book" | "sans" | "mono";
  align: "split" | "center";
  color: "auto" | "pine" | "cherry" | "cobalt";
  price: number;
  minutes: number;
  format: "Онлайн" | "У репетитора" | "Онлайн или у репетитора";
  cta: string;
  links: Record<Channel, string>;
  booking: boolean;
  blocks: Block[];
};
export type Space = {
  zone: string;
  email: string;
  teacher: string;
  plan: Plan;
  active: boolean;
  paidUntil: string | null;
  orders: {
    plan: Plan;
    period: import("./plans").Period;
    amountMinor: number;
    created: string;
    until: string;
  }[];
  requested: Plan | null;
  pilot: boolean;
  revision: number;
  draft: Site;
  published: number | null;
  slug: string | null;
  pictures?: string[];
  releases: { revision: number; created: string; title: string }[];
  botReady: boolean;
  linked: boolean;
};
export function block(kind: BlockKind, id: string): Block {
  const basic = {
    id,
    kind,
    visible: true,
    title: "",
    text: "",
    image: "desk",
    items: [],
  };
  switch (kind) {
    case "hero":
      return {
        ...basic,
        title: "Разберёмся вместе",
        text: "Объясню сложное на знакомых примерах. На первой встрече обсудим вашу цель и составим план занятий.",
      };
    case "about":
      return {
        ...basic,
        title: "Как я преподаю",
        text: "Начинаем с того, что уже получается. Затем разбираем новую тему по шагам и пробуем решить задачу самостоятельно. В конце урока записываем, что стоит повторить.",
      };
    case "lesson":
      return {
        ...basic,
        title: "Индивидуальные занятия",
        text: "Подберём удобное время и темп. После встречи вы получите задание с разбором.",
      };
    case "faq":
      return {
        ...basic,
        title: "Частые вопросы",
        items: [
          {
            title: "Что подготовить к первой встрече?",
            text: "Возьмите тетрадь и примеры заданий, которые вызывают вопросы.",
          },
          {
            title: "Как перенести занятие?",
            text: "Напишите мне заранее, и мы подберём другое время.",
          },
        ],
      };
    case "quote":
      return { ...basic };
    case "photo":
      return { ...basic, image: "reading" };
    case "game":
      return { ...basic, ...makeChallenge("balance") };
    case "text":
      return { ...basic, title: "Программа занятий" };
    case "cards":
      return {
        ...basic,
        title: "С чем я помогу",
        items: [
          {
            title: "Школьная программа",
            text: "Разберём непонятные темы и закроем пробелы.",
          },
          {
            title: "Подготовка к экзамену",
            text: "Потренируемся на заданиях из демоверсий.",
          },
          {
            title: "Домашние задания",
            text: "Научимся проверять свои решения и замечать ошибки.",
          },
        ],
      };
    case "steps":
      return {
        ...basic,
        title: "Как проходят занятия",
        items: [
          {
            title: "Знакомство",
            text: "Обсудим, чего вы хотите достичь к концу курса.",
          },
          {
            title: "Диагностика",
            text: "Решим несколько заданий и составим план занятий.",
          },
          {
            title: "Практика",
            text: "На каждом уроке разберём новую тему и закрепим её в упражнениях.",
          },
        ],
      };
    case "stats":
      return {
        ...basic,
        title: "В цифрах",
        items: [
          { title: "60 минут", text: "один урок" },
          { title: "4 недели", text: "один модуль" },
          { title: "6 человек", text: "в группе" },
        ],
      };
    case "course":
      return {
        ...basic,
        title: "Разбор домашней работы",
        text: "Вместе проверим решения и разберём трудные задания.",
        course: { minutes: 30, price: 1500, format: "Онлайн" },
      };
    case "education":
      return {
        ...basic,
        title: "Образование и опыт",
        items: [{ title: "", text: "" }],
      };
    case "gallery":
      return {
        ...basic,
        title: "Галерея",
        items: ["library", "desk", "reading"].map((image) => ({
          title: "",
          text: "",
          image,
        })),
      };
    case "feature":
      return {
        ...basic,
        title: "На занятии",
        text: "Сначала решаем задачу вместе, затем вы пробуете сами. Я подсказываю, где стоит проверить решение.",
        image: "desk",
      };
    case "button":
      return { ...basic, title: "Связаться", destination: "contact" };
    case "contact":
      return {
        ...basic,
        title: "Договоримся об уроке?",
        text: "Напишите, чему вы хотите научиться и когда вам удобно заниматься.",
      };
  }
}
export function makeSite(
  name = "",
  subject = "Математика",
  theme: Theme = "paper",
): Site {
  const blocks = (["hero", "about", "lesson", "faq", "contact"] as const).map(
    (kind) => block(kind, kind),
  );
  blocks[0].title =
    subject === "Математика" ? "Математика без спешки" : "Разберёмся вместе";
  return {
    name,
    subject,
    slug: "",
    image: templates[theme].image,
    theme,
    font: templates[theme].font,
    color: "auto",
    align: "split",
    price: 1500,
    minutes: 60,
    format: "Онлайн",
    cta: "Записаться на урок",
    links: { telegram: "", max: "", vk: "" },
    booking: false,
    blocks,
  };
}
export function withTemplate(s: Site, theme: Theme): Site {
  const tpl = templates[theme];
  return {
    ...s,
    theme,
    font: tpl.font,
    image:
      !s.look && s.image === templates[s.theme].image ? tpl.image : s.image,
    color: "auto",
    align: "split",
    accent: undefined,
    background: undefined,
  };
}
export function slugify(s: string) {
  const ru: Record<string, string> = {
    а: "a",
    б: "b",
    в: "v",
    г: "g",
    д: "d",
    е: "e",
    ё: "yo",
    ж: "zh",
    з: "z",
    и: "i",
    й: "y",
    к: "k",
    л: "l",
    м: "m",
    н: "n",
    о: "o",
    п: "p",
    р: "r",
    с: "s",
    т: "t",
    у: "u",
    ф: "f",
    х: "h",
    ц: "ts",
    ч: "ch",
    ш: "sh",
    щ: "sch",
    ъ: "",
    ы: "y",
    ь: "",
    э: "e",
    ю: "yu",
    я: "ya",
  };
  return Array.from(s.trim().toLowerCase(), (c) => ru[c] ?? c)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 40)
    .replace(/^-+|-+$/g, "");
}
export function messenger(key: Channel, raw: string) {
  const s = raw.trim();
  const hosts = {
    telegram: ["t.me"],
    max: ["max.ru"],
    vk: ["vk.com", "vk.ru", "m.vk.com", "vk.me"],
  };
  if (!s || /[\s\\\u0000-\u001f]/.test(s)) return "";
  const nick =
    key === "telegram"
      ? /^@?[a-zA-Z0-9_]{5,32}$/
      : key === "vk"
        ? /^@?[a-zA-Z0-9_.-]{3,80}$/
        : null;
  const path = nick?.test(s)
    ? "https://" + hosts[key][0] + "/" + s.replace(/^@/, "")
    : s.startsWith("https://")
      ? s
      : "https://" + s;
  try {
    const url = new URL(path);
    if (
      url.protocol !== "https:" ||
      !hosts[key].includes(url.hostname) ||
      url.port ||
      url.username ||
      url.password ||
      url.pathname.length < 2
    )
      return "";
    return url.href;
  } catch {
    return "";
  }
}
export function contactLinks(s: Site) {
  const links: { key: string; label: string; url: string }[] = (
    Object.keys(channels) as Channel[]
  )
    .map((key) => ({
      key,
      label: channels[key],
      url: messenger(key, s.links[key]),
    }))
    .filter((l) => !!l.url);
  const mail = s.publicEmail?.trim(),
    phone = s.publicPhone?.trim();
  if (mail && /^[^\s@?&#:]+@[^\s@?&#:]+\.[^\s@?&#:]+$/u.test(mail))
    links.push({ key: "email", label: mail, url: "mailto:" + mail });
  if (
    phone &&
    /^\+?[\d\s()-]+$/.test(phone) &&
    /^\d{7,15}$/.test(phone.replace(/\D/g, ""))
  )
    links.push({
      key: "phone",
      label: phone,
      url: "tel:" + phone.replace(/[\s()-]/g, ""),
    });
  return links;
}

export function externalLink(raw: string) {
  if (!/^https:\/\//i.test(raw) || /[\s\\\u0000-\u001f]/.test(raw)) return "";
  try {
    const url = new URL(raw);
    return url.protocol === "https:" && !url.username && !url.password
      ? url.href
      : "";
  } catch {
    return "";
  }
}

export function pagePath(s: Site, page?: SitePage) {
  return "/t/" + s.slug + (page ? "/" + page.slug : "");
}
export function lessonLabel(s: Site) {
  const to = s.blocks[0].destination;
  return ((!to || to === "contact") && s.cta.trim()) || "Записаться на урок";
}
export function pageMeta(s: Site, page?: SitePage) {
  const seo = page ? page.seo : s.seo;
  const hero = (page?.blocks || s.blocks)[0];
  return {
    title:
      seo?.title.trim() ||
      (page
        ? page.title + " · " + s.name
        : [s.name, s.subject].filter(Boolean).join(" · ")) ||
      hero.title,
    description:
      seo?.description.trim() || hero.text.slice(0, 180) || hero.title,
  };
}
export function pageView(s: Site, page?: SitePage): Site {
  if (!page) return s;
  return { ...s, blocks: page.blocks, image: page.blocks[0].image };
}
export function writePage(
  s: Site,
  page: SitePage | undefined,
  view: Site,
): Site {
  if (!page) return view;
  const blocks = view.blocks.map((b, i) =>
    i ? b : { ...b, image: view.image },
  );
  return {
    ...view,
    blocks: s.blocks,
    image: s.image,
    pages: s.pages?.map((p) => (p.id === page.id ? { ...p, blocks } : p)),
  };
}

// The public snapshot is also used for static export and photo access checks.
export function visibleSite(s: Site): Site {
  const project = (blocks: Block[], secondary = false) =>
    blocks
      .filter((b) => b.visible)
      .map((b) => ({
        ...b,
        image:
          b.kind === "photo" ||
          b.kind === "feature" ||
          (secondary && b.kind === "hero")
            ? b.image
            : "none",
      }));
  const { app: _, ...publicFields } = s;
  return {
    ...publicFields,
    blocks: project(s.blocks),
    pages: s.pages
      ?.filter((p) => p.visible)
      .map((p) => ({ ...p, blocks: project(p.blocks, true) })),
  };
}
export function sitePictures(s: Site) {
  const all = [s.blocks, ...(s.pages || []).map((p) => p.blocks)].flat();
  return [
    ...new Set(
      [
        s.image,
        ...all.flatMap((b) => [b.image, ...b.items.map((i) => i.image)]),
      ].filter((v): v is string => !!v?.startsWith("pic:")),
    ),
  ];
}

export type Issue = {
  message: string;
  pageId: string;
  blockId?: string;
  tab: "blocks" | "pages" | "contact" | "publish" | "app";
};
export function publicationIssues(s: Site, plan: Plan): Issue[] {
  const issues: Issue[] = [];
  const home = (
    message: string,
    tab: Issue["tab"] = "blocks",
    blockId = s.blocks[0].id,
  ) => issues.push({ message, tab, pageId: homeId, blockId });
  const app = s.app;
  if (app?.enabled) {
    if (plan !== "full")
      home(
        "Для приложения выберите «Вся Пара» или отключите его публикацию",
        "app",
      );
    if (!app.name.trim() || !app.shortName.trim())
      home("Заполните название приложения и подпись иконки", "app");
    for (const role of appRoles) {
      const screen = app.screens[role];
      const visible = screen.sections.filter((section) => section.visible);
      if (
        !screen.heading.trim() ||
        !visible.length ||
        visible.some((section) => !section.label.trim())
      )
        home(
          "Заполните заголовок и разделы кабинета «" + roleNames[role] + "»",
          "app",
        );
    }
    if (app.materials && !externalLink(app.materials))
      home("Для материалов нужна ссылка с https://", "app");
  }
  if (s.name.trim().length < 2) home("Укажите имя на обложке");
  if (!s.subject.trim()) home("Заполните предмет на обложке");
  if (s.blocks[0].destination !== "none" && !s.cta.trim())
    home("Заполните текст кнопки на обложке");
  if (!/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(s.slug))
    home("Укажите адрес из 3–40 латинских букв, цифр или дефисов", "publish");
  const links = contactLinks(s);
  for (const key of Object.keys(channels) as Channel[])
    if (s.links[key] && !messenger(key, s.links[key]))
      home("Проверьте ссылку на " + channels[key], "contact");
  if (s.publicEmail?.trim() && !links.some((l) => l.key === "email"))
    home("Проверьте публичную почту", "contact");
  if (s.publicPhone?.trim() && !links.some((l) => l.key === "phone"))
    home("Проверьте телефон. Нужно от 7 до 15 цифр", "contact");

  if (!links.length && !(plan !== "site" && (s.booking || s.inquiry)))
    home("Добавьте способ связи в разделе «Запись»", "contact");
  if (
    !Number.isInteger(s.price) ||
    s.price <= 0 ||
    s.price > 100000 ||
    !Number.isInteger(s.minutes) ||
    s.minutes < 15 ||
    s.minutes > 240
  ) {
    const lesson = s.blocks.find((b) => b.kind === "lesson");
    home(
      "Укажите ставку от 1 до 100 000 ₽ и длительность от 15 до 240 минут",
      lesson ? "blocks" : "contact",
      lesson?.id || s.blocks.at(-1)?.id,
    );
  }

  const pages = s.pages || [];
  const paths = new Set<string>();
  const check = (blocks: Block[], page?: SitePage) => {
    const pageId = page?.id || homeId;
    const prefix = page ? "«" + (page.title || "Без названия") + "» · " : "";
    if (page) {
      if (!page.title.trim())
        issues.push({
          message: "Укажите название страницы в меню",
          tab: "pages",
          pageId,
        });
      if (!/^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/.test(page.slug))
        issues.push({
          message: prefix + "Проверьте адрес страницы",
          tab: "pages",
          pageId,
        });
      else if (paths.has(page.slug))
        issues.push({
          message: prefix + "Адрес страницы повторяется",
          tab: "pages",
          pageId,
        });
      paths.add(page.slug);
    }
    for (const b of blocks) {
      if (!b.visible) continue;
      const fail = (message: string) =>
        issues.push({
          message: prefix + message,
          tab: b.kind === "contact" ? "contact" : "blocks",
          pageId,
          blockId: b.id,
        });
      if (b.kind === "quote" && (!b.text.trim() || !b.title.trim()))
        fail("Заполните отзыв и имя автора или скройте блок");
      else if (b.kind === "photo" && b.image === "none")
        fail("Добавьте иллюстрацию или скройте блок");
      else if (b.kind !== "photo" && !b.title.trim())
        fail("Заполните заголовок блока «" + blockTitles[b.kind] + "»");
      else if (b.kind === "text" && !b.text.trim())
        fail("Заполните текстовый блок или скройте его");
      else if (b.kind === "game" && activityIssue(b.game))
        fail(activityIssue(b.game));
      else if (b.kind === "feature" && b.image === "none")
        fail("Добавьте фото к тексту");
      else if (
        ["cards", "stats", "steps", "faq", "education"].includes(b.kind) &&
        (!b.items.length ||
          b.items.some((i) => !i.title.trim() || !i.text.trim()))
      )
        fail("Заполните все поля в блоке «" + blockTitles[b.kind] + "»");
      else if (
        b.kind === "course" &&
        (!b.course || b.course.price < 1 || b.course.minutes < 15)
      )
        fail("Укажите ставку и длительность занятия от 15 минут");
      else if (
        b.kind === "gallery" &&
        (!b.items.length || b.items.some((i) => !i.image || i.image === "none"))
      )
        fail("Выберите изображения для галереи");
      if (b.kind === "button" || b.kind === "hero") {
        const to = b.destination ?? "contact";
        if (to.startsWith("block:")) {
          if (
            !blocks.some(
              (part) =>
                part.id === to.slice(6) && part.id !== b.id && part.visible,
            )
          )
            fail("Кнопка ведёт на скрытый или удалённый блок");
        } else if (to.startsWith("page:")) {
          const id = to.slice(5);
          if (id !== homeId && !pages.some((p) => p.id === id && p.visible))
            fail("Кнопка ведёт на скрытую или удалённую страницу");
        } else if (
          to !== "contact" &&
          !(to === "none" && b.kind === "hero") &&
          !externalLink(to)
        )
          fail("Укажите полную ссылку для кнопки с https://");
      }
    }
  };
  check(s.blocks);
  for (const page of pages) if (page.visible) check(page.blocks, page);
  return issues;
}
export function publicationError(s: Site, plan: Plan) {
  return publicationIssues(s, plan)[0]?.message || "";
}

export type LessonOption = {
  id: string;
  subject: string;
  price: number;
  minutes: number;
  format: Site["format"];
};
export function lessonOptions(s: Site): LessonOption[] {
  const { subject, price, format, minutes } = s;
  const options: LessonOption[] = [
    { id: "main", subject, price, format, minutes },
  ];
  const add = (id: string, blocks: Block[]) => {
    for (const b of blocks)
      if (b.visible && b.kind === "course" && b.course)
        options.push({ id: id + ":" + b.id, subject: b.title, ...b.course });
  };
  add(homeId, s.blocks);
  for (const p of s.pages || []) if (p.visible) add(p.id, p.blocks);
  return options;
}

function luminance(hex: string) {
  const values = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * values[0] + 0.7152 * values[1] + 0.0722 * values[2];
}
export function contrast(a: string, b: string) {
  const x = luminance(a),
    y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
export function palette(s: Site) {
  const theme = templates[s.theme];
  const paper = s.background || theme.paper;
  const dark = luminance(paper) < 0.18;
  const ink = s.background ? (dark ? "#ffffff" : "#101015") : theme.ink;
  const colors = {
    auto: theme.accent,
    pine: dark ? "#ade6c8" : "#18553c",
    cherry: dark ? "#f9b9ba" : "#89354c",
    cobalt: dark ? "#a8cdff" : "#1747ae",
  };
  const accent = s.accent || colors[s.color];
  const inverse = luminance(accent) < 0.18 ? "#ffffff" : "#090a0d";
  const link = contrast(accent, paper) >= 4.5 ? accent : ink;
  return { paper, ink, accent, inverse, link, dark };
}
