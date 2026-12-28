import {
  block,
  makeSite,
  pageView,
  slugify,
  type Site,
  type SitePage,
  type Theme,
  type Block,
  type BlockKind,
} from "./site";

function section(kind: BlockKind, data: Partial<Block> = {}): Block {
  return { ...block(kind, crypto.randomUUID()), ...data };
}
export const lessonTemplates = {
  school: {
    label: "Школьная программа",
    subject: "Математика",
    theme: "glass",
    image: "kitten",
    title: "Математика без спешки",
    text: "Объясню сложное на знакомых примерах. На первой встрече обсудим вашу цель и составим план занятий.",
  },
  exam: {
    label: "Подготовка к ЕГЭ",
    subject: "Профильная математика",
    theme: "atlas",
    image: "geometry",
    title: "Готовимся к ЕГЭ по математике",
    text: "Начнём с пробного варианта. По его результатам выберем темы и составим план до экзамена.",
  },
  languages: {
    label: "Иностранные языки",
    subject: "Английский язык",
    theme: "paper",
    image: "study",
    title: "Английский для живого общения",
    text: "На каждом уроке говорим по-английски. Вместе научимся поддерживать разговор, понимать собеседника и задавать вопросы.",
  },
  primary: {
    label: "Начальная школа",
    subject: "Чтение и русский язык",
    theme: "bloom",
    image: "cat",
    title: "Читаем и понимаем текст",
    text: "Будем читать короткие истории, обсуждать героев и придумывать свои концовки. Занимаемся в темпе ребёнка.",
  },
  russian: {
    label: "Подготовка к ОГЭ",
    subject: "Русский язык",
    theme: "studio",
    image: "pencils",
    title: "Русский язык в девятом классе",
    text: "Разберём задания ОГЭ и научимся писать связный текст. Начнём с короткой работы, чтобы понять, что повторить в первую очередь.",
  },
  coding: {
    label: "Программирование",
    subject: "Информатика и Python",
    theme: "glass",
    image: "geometry",
    title: "Первая программа на Python",
    text: "Пройдём путь от первой строки кода до собственного небольшого проекта. На уроке пишем и проверяем программы вместе.",
  },
  creative: {
    label: "Творческие занятия",
    subject: "Лепка из глины",
    theme: "linen",
    image: "clay",
    title: "Керамика с первого урока",
    text: "Покажу, как превратить кусок глины в чашку, миску или вазу. Начнём с ручной лепки, затем попробуем гончарный круг.",
  },
} as const satisfies Record<
  string,
  {
    label: string;
    subject: string;
    theme: Theme;
    image: string;
    title: string;
    text: string;
  }
>;
export type LessonTemplate = keyof typeof lessonTemplates;

const pageNames = {
  blank: "Новая страница",
  program: "Программа",
  about: "О преподавателе",
  examples: "Примеры работ",
  materials: "Материалы",
  faq: "Вопросы",
};
export type PagePreset = keyof typeof pageNames;
export const pageTypes = Object.entries(pageNames) as [PagePreset, string][];

export function uniquePath(title: string, pages: SitePage[]) {
  const base = slugify(title) || "page";
  let result = base;
  for (let n = 2; pages.some((p) => p.slug === result); n++) {
    const suffix = "-" + n;
    result = base.slice(0, 40 - suffix.length).replace(/-+$/, "") + suffix;
  }
  return result;
}
export function createPage(site: Site, preset: PagePreset): SitePage {
  const title = pageNames[preset];
  const inner: Block[] = [];
  switch (preset) {
    case "program":
      inner.push(section("steps"), section("lesson"));
      break;
    case "about":
      inner.push(section("about"), section("education"));
      break;
    case "examples":
      inner.push(section("gallery", { title: "Работы с занятий" }));
      break;
    case "materials":
      inner.push(
        section("text", {
          title: "Для самостоятельной работы",
          text: "Здесь можно найти материалы для повторения тем после урока.",
        }),
        section("button", {
          title: "Открыть материалы",
          destination: "https://",
        }),
      );
      break;
    case "faq":
      inner.push(section("faq", { title: "Перед первым уроком" }));
      break;
  }
  return {
    id: crypto.randomUUID(),
    title,
    visible: true,
    slug: uniquePath(title, site.pages || []),
    blocks: [
      section("hero", {
        title,
        text: "",
        image: "none",
        destination: "none",
        spacing: "tight",
      }),
      ...inner,
      section("contact"),
    ],
  };
}
export function copyPage(site: Site, source?: SitePage): SitePage {
  const view = pageView(site, source),
    title = (source?.title || "Главная").slice(0, 33) + " · копия";
  const id = crypto.randomUUID();
  const ids = new Map(view.blocks.map((b) => [b.id, crypto.randomUUID()]));
  return {
    id,
    title,
    visible: false,
    slug: uniquePath(title, site.pages || []),
    seo: source ? source.seo : site.seo,
    blocks: view.blocks.map((b, i) => ({
      ...b,
      id: ids.get(b.id)!,
      image: i ? b.image : view.image,
      ...(!source && !i && { cta: site.cta }),
      ...(b.destination?.startsWith("block:") &&
        ids.has(b.destination.slice(6)) && {
          destination: "block:" + ids.get(b.destination.slice(6)),
        }),
      ...(source &&
        b.destination === "page:" + source.id && { destination: "page:" + id }),
    })),
  };
}

export function startFrom(s: Site, preset: LessonTemplate): Site {
  const t = lessonTemplates[preset];
  const site = makeSite(s.name, t.subject, t.theme);
  Object.assign(site, {
    slug: s.slug,
    links: s.links,
    app: s.app,
    publicEmail: s.publicEmail,
    publicPhone: s.publicPhone,
    inquiry: s.inquiry,
    inquiryLabel: s.inquiryLabel,
    image: s.image.startsWith("pic:") ? s.image : t.image,
    price: s.price,
    minutes: s.minutes,
    format: s.format,
    booking: s.booking,
  });
  const [hero, about, lesson, faq, contact] = site.blocks;
  hero.title = t.title;
  hero.text = t.text;
  switch (preset) {
    case "school":
      site.blocks = [
        hero,
        section("cards", { tone: "wash" }),
        about,
        lesson,
        faq,
        contact,
      ];
      break;
    case "exam": {
      const program = createPage(site, "program");
      program.blocks[1] = {
        ...program.blocks[1],
        title: "От диагностики к экзамену",
        items: [
          {
            title: "Пробный вариант",
            text: "Пишем работу с таймером, разбираем ошибки и выбираем цель.",
          },
          {
            title: "Базовые задания",
            text: "Повторяем уравнения, функции, геометрию и теорию вероятностей.",
          },
          {
            title: "Задания с развёрнутым ответом",
            text: "Учимся обосновывать каждый шаг и оформлять решение.",
          },
        ],
      };
      site.pages = [program];
      site.shape = "soft";
      site.blocks = [
        hero,
        section("button", {
          title: "Посмотреть программу",
          destination: "page:" + program.id,
          spacing: "tight",
          tone: "wash",
        }),
        { ...lesson, title: "Подготовка к экзамену" },
        section("course", {
          title: "Разбор пробника",
          text: "Проверим ваш вариант и разберём задачи, на которых вы потеряли баллы.",
          course: { minutes: 45, price: s.price, format: s.format },
        }),
        faq,
        contact,
      ];
      break;
    }
    case "languages":
      site.blocks = [
        hero,
        section("cards", {
          title: "Что будем делать",
          items: [
            {
              title: "Говорить",
              text: "Разыграем знакомые ситуации из путешествий и работы.",
            },
            {
              title: "Слушать",
              text: "Разберём отрывки из интервью и подкастов.",
            },
            {
              title: "Писать",
              text: "Составим письмо, заполним анкету и напишем отзыв.",
            },
          ],
          tone: "wash",
        }),
        lesson,
        section("course", {
          title: "Разговорная практика",
          text: "Полчаса диалога на выбранную тему. В конце встречи соберём новые выражения.",
          course: { minutes: 30, price: s.price, format: "Онлайн" },
        }),
        faq,
        contact,
      ];
      break;
    case "primary":
      site.align = "center";
      site.blocks = [
        hero,
        section("feature", {
          image: "pencils",
          title: "От букв к историям",
          text: "Чередуем упражнения со словесными играми и рисованием. В конце встречи расскажу родителям, что можно повторить дома.",
          tone: "wash",
        }),
        {
          ...lesson,
          title: "Урок чтения",
          text: "Занимаемся один на один. Подберу рассказы и упражнения по интересам ребёнка.",
        },
        {
          ...contact,
          title: "Обсудим первый урок?",
          text: "Расскажите, в каком классе учится ребёнок и что пока даётся с трудом.",
        },
      ];
      break;
    case "russian": {
      const steps = section("steps", {
        title: "Что будем отрабатывать",
        items: [
          {
            title: "Изложение",
            text: "Научимся слышать главную мысль и сжимать текст без потери смысла.",
          },
          {
            title: "Орфография и пунктуация",
            text: "Разберём правила на примерах, заведём тетрадь повторяющихся ошибок.",
          },
          {
            title: "Сочинение",
            text: "Сформулируем тезис, подберём аргументы из текста и сделаем вывод.",
          },
        ],
        tone: "wash",
      });
      hero.destination = "block:" + steps.id;
      site.cta = "План подготовки";
      site.shape = "soft";
      site.blocks = [
        hero,
        steps,
        { ...lesson, title: "Подготовка к ОГЭ" },
        section("course", {
          title: "Проверка сочинения",
          text: "До урока вы присылаете работу, на встрече мы разбираем её по критериям и вместе редактируем текст.",
          course: { minutes: 30, price: s.price, format: "Онлайн" },
          cta: "Разобрать сочинение",
        }),
        faq,
        contact,
      ];
      break;
    }
    case "coding": {
      site.font = "mono";
      site.shape = "soft";
      site.accent = "#9cebc2";
      const program = createPage(site, "program");
      program.blocks[1] = {
        ...program.blocks[1],
        title: "Собираем викторину",
        items: [
          {
            title: "Переменные и ввод",
            text: "Спросим имя игрока, сохраним его и напечатаем приветствие.",
          },
          {
            title: "Условия и циклы",
            text: "Научим программу задавать вопросы, проверять ответы и считать очки.",
          },
          {
            title: "Завершение проекта",
            text: "Придумаем вопросы, проверим разные варианты ответов и исправим ошибки.",
          },
        ],
      };
      program.blocks[2] = {
        ...lesson,
        id: program.blocks[2].id,
        title: "Практика по Python",
      };
      site.pages = [program];
      hero.destination = "page:" + program.id;
      site.cta = "Посмотреть программу";
      site.blocks = [
        hero,
        section("feature", {
          image: "cat",
          title: "Для начинающих",
          text: "Достаточно уметь пользоваться компьютером. На первом занятии настроим редактор и запустим короткую программу.",
          layout: "reverse",
          tone: "wash",
        }),
        { ...lesson, title: "Практика по Python" },
        {
          ...contact,
          title: "Что хотите написать?",
          text: "Расскажите о своей идее и опыте. Вместе выберем задачу для первого занятия.",
        },
      ];
      break;
    }
    case "creative":
      site.format = "У репетитора";
      site.shape = "square";
      site.blocks = [
        hero,
        section("gallery", {
          title: "Что будем лепить",
          items: [
            { image: "blue", title: "Тарелки с глазурью", text: "" },
            { image: "wheel", title: "Чаша на круге", text: "" },
            { image: "clay", title: "Ваза с ручками", text: "" },
          ],
        }),
        {
          ...lesson,
          title: "Индивидуальный урок лепки",
          text: "Выберем форму, слепим изделие и подготовим его к обжигу.",
          tone: "wash",
        },
        {
          ...contact,
          title: "Выберем день занятия?",
          text: "Напишите, что хочется сделать своими руками. Я подберу материалы к нашей встрече.",
        },
      ];
  }
  return site;
}
