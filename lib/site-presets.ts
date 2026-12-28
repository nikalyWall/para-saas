import { makeChallenge, type GameContent, type GameKind } from "./activities";
import type { CoverLook } from "./covers";
import type { teacherPhotos } from "./teacher-photos";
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
type Direction = "Языки" | "Экзамены" | "Науки" | "Искусство" | "Школа";
type Template = {
  label: string;
  subject: string;
  theme: Theme;
  image: keyof typeof teacherPhotos;
  title: string;
  text: string;
  group: Direction;
  accent: string;
  background: string;
  format?: Site["format"];
  font?: Site["font"];
  shape?: Site["shape"];
  task: GameKind;
};
export const lessonTemplates = {
  school: {
    label: "Школьная программа",
    subject: "Математика",
    theme: "atlas",
    image: "algebra",
    group: "Школа",
    task: "balance",
    title: "Математика без спешки",
    text: "От дробей до графиков. На уроках для 5–9 классов рисуем схемы, разбираем ошибки и учимся объяснять каждый шаг.",
    background: "#f5f7f4",
    accent: "#244ce3",
    shape: "soft",
  },
  languages: {
    label: "Иностранные языки",
    subject: "Английский язык",
    theme: "paper",
    image: "english",
    group: "Языки",
    task: "phrase",
    title: "Английский для жизни",
    text: "Закажите кофе, спросите дорогу и расскажите о себе. На занятиях для взрослых разыгрываем ситуации, которые встретятся в поездке.",
    background: "#fff7e9",
    accent: "#ad2824",
    shape: "pill",
  },
  coding: {
    label: "Программирование",
    subject: "Информатика и Python",
    theme: "glass",
    image: "code",
    group: "Науки",
    task: "route",
    title: "Ваш первый проект на Python",
    text: "Пишите код с первого занятия. Начнём с простых команд и соберём свою игру с развилками, очками и финалом.",
    background: "#101519",
    accent: "#bcf657",
    shape: "soft",
  },
  exam: {
    label: "Подготовка к ЕГЭ",
    subject: "Профильная математика",
    theme: "glass",
    image: "exam",
    group: "Экзамены",
    task: "balance",
    title: "Готовимся к ЕГЭ по математике",
    text: "На пробном варианте найдём, где теряются баллы. Составим план до экзамена и каждую неделю будем сверять его с решениями.",
    background: "#151615",
    accent: "#ffc440",
    shape: "soft",
  },
  russian: {
    label: "Подготовка к ОГЭ",
    subject: "Русский язык",
    theme: "studio",
    image: "russian",
    group: "Экзамены",
    task: "quiz",
    title: "Писать точно и свободно",
    text: "Русский язык для 9 класса. Находим логику в правилах, учимся сокращать текст и защищать свою позицию в сочинении.",
    background: "#f6efe3",
    accent: "#812b3f",
    font: "book",
    shape: "square",
  },
  primary: {
    label: "Начальная школа",
    subject: "Чтение и русский язык",
    theme: "bloom",
    image: "primary",
    group: "Школа",
    task: "phrase",
    title: "Читаем целые истории",
    text: "От короткого слова до пересказа любимой книги. Для учеников 1–4 классов, которым хочется читать увереннее и понимать прочитанное.",
    background: "#fff8eb",
    accent: "#5833bc",
    font: "sans",
    shape: "pill",
  },
  physics: {
    label: "Физика",
    subject: "Физика",
    theme: "glass",
    image: "optics",
    group: "Науки",
    task: "quiz",
    title: "От опыта к формуле",
    text: "Почему у радуги несколько цветов? Разбираем свет, движение и электричество на примерах из жизни, а потом решаем задачи.",
    background: "#0b0c16",
    accent: "#c9b9ff",
    shape: "pill",
  },
  creative: {
    label: "Творческие занятия",
    subject: "Лепка из глины",
    theme: "linen",
    image: "pottery",
    group: "Искусство",
    task: "phrase",
    title: "Керамика с первого урока",
    text: "Слепите свою первую чашку вручную или за гончарным кругом. На занятии в мастерской подберём форму, фактуру и глазурь.",
    background: "#f4ede0",
    accent: "#883a22",
    shape: "square",
    format: "У репетитора",
  },
  chemistry: {
    label: "Химия",
    subject: "Химия",
    theme: "atlas",
    image: "chemistry",
    group: "Науки",
    task: "pairs",
    title: "Разговор на языке химии",
    text: "Учимся читать таблицу Менделеева, уравнивать реакции и понимать, почему вещества ведут себя по-разному. Для 8–11 классов.",
    background: "#edf6fc",
    accent: "#0052a0",
    shape: "soft",
  },
  geography: {
    label: "География",
    subject: "География",
    theme: "glass",
    image: "map",
    group: "Науки",
    task: "pairs",
    title: "Читать мир по карте",
    text: "Смотрим на снимки Земли, строим маршруты и выясняем, как рельеф и климат меняют жизнь людей.",
    background: "#122823",
    accent: "#f1da87",
    shape: "pill",
  },
  history: {
    label: "История",
    subject: "История",
    theme: "paper",
    image: "ancient",
    group: "Школа",
    task: "phrase",
    title: "История в лицах и событиях",
    text: "Читаем письма, изучаем карты, сравниваем эпохи. Вместе соберём хронологию, в которой у каждого события есть причина.",
    background: "#f4ead6",
    accent: "#774623",
    shape: "square",
  },
  music: {
    label: "Фортепиано",
    subject: "Музыка",
    theme: "glass",
    image: "keys",
    group: "Искусство",
    task: "pairs",
    title: "Сесть за фортепиано",
    text: "Для взрослых с любым опытом. Поставим руки, поработаем над ритмом и подберём пьесу, которую хочется сыграть целиком.",
    background: "#19171a",
    accent: "#efd3b2",
    font: "book",
    shape: "pill",
  },
  biology: {
    label: "Биология",
    subject: "Биология",
    theme: "paper",
    image: "biology",
    group: "Науки",
    task: "quiz",
    title: "От клетки до экосистемы",
    text: "Сравниваем микрофотографии, рисуем схемы и учимся видеть связи между строением и функциями живых организмов.",
    background: "#ebf3e5",
    accent: "#165643",
    font: "sans",
    shape: "soft",
  },
} as const satisfies Record<CoverLook, Template>;
export type LessonTemplate = keyof typeof lessonTemplates;
export const templateIds = Object.keys(lessonTemplates) as LessonTemplate[];

export const trialLabels: Record<GameKind, string> = {
  balance: "Решить уравнение",
  pairs: "Собрать пары",
  phrase: "Собрать по порядку",
  route: "Запустить робота",
  quiz: "Пройти мини-тест",
};

export function trialFor(preset: LessonTemplate): GameContent {
  const quiz = (
    title: string,
    text: string,
    items: [string, string, string, string, string][],
  ): GameContent => ({
    title,
    text,
    game: {
      kind: "quiz",
      cards: items.map(([front, back, a, b, hint]) => ({
        front,
        back,
        other: [a, b],
        hint,
      })),
    },
  });
  const pairs = (
    title: string,
    text: string,
    items: [string, string][],
  ): GameContent => ({
    title,
    text,
    game: {
      kind: "pairs",
      cards: items.map(([front, back]) => ({ front, back })),
    },
  });
  const phrase = (
    title: string,
    text: string,
    items: [string, string][],
  ): GameContent => ({
    title,
    text,
    game: {
      kind: "phrase",
      cards: items.map(([front, back]) => ({ front, back })),
    },
  });
  switch (preset) {
    case "school":
      return makeChallenge("balance");
    case "exam":
      return {
        title: "Разминка перед вариантом",
        text: "Решите три линейных уравнения. Подставьте свой ответ в левую часть и проверьте, совпадёт ли она с правой.",
        game: { kind: "balance", level: "second", cards: [] },
      };
    case "coding":
      return makeChallenge("route");
    case "languages":
      return makeChallenge("phrase");
    case "primary":
      return phrase(
        "Слово за словом",
        "Соберите слова из слогов. Читайте каждый слог вслух, а потом произнесите слово целиком.",
        [
          ["В ней читают сказки", "кни | га"],
          ["Его складывают из бумаги и запускают в небо", "са | мо | лёт"],
          ["Книга, по которой учат буквы", "аз | бу | ка"],
        ],
      );
    case "russian":
      return quiz(
        "Где прячется ошибка?",
        "Три коротких задания на орфографию, ударение и пунктуацию. После каждого решения появится разбор.",
        [
          [
            "Как пишется это слово?",
            "искусство",
            "исскуство",
            "искуство",
            "В слове «искусство» одна «с» после «и» и две «с» после «у».",
          ],
          [
            "В каком слове правильно выделена ударная гласная?",
            "звонИт",
            "звОнит",
            "красивЕе",
            "В глаголе «звонит» ударение падает на второй слог.",
          ],
          [
            "Где верно поставлена запятая?",
            "Я знаю, что ты придёшь.",
            "Я знаю что, ты придёшь.",
            "Я, знаю что ты придёшь.",
            "Союз «что» присоединяет придаточную часть. Запятая ставится перед союзом.",
          ],
        ],
      );
    case "physics":
      return quiz(
        "Свет и тень",
        "Проверьте три предположения об оптике. Сначала представьте опыт, затем выберите результат.",
        [
          [
            "Какой цвет сильнее отклоняется в обычной стеклянной призме?",
            "Фиолетовый",
            "Красный",
            "Одинаково",
            "Для фиолетового света показатель преломления обычного стекла выше, чем для красного.",
          ],
          [
            "Ложка в стакане воды кажется изогнутой. Почему?",
            "Свет преломляется",
            "Металл расширяется",
            "Свет исчезает в воде",
            "На границе воды и воздуха лучи меняют направление. Поэтому подводная часть кажется смещённой.",
          ],
          [
            "Луч падает на зеркало под углом 30° к нормали. Чему равен угол отражения?",
            "30°",
            "60°",
            "90°",
            "Углы падения и отражения измеряют от нормали. Они равны.",
          ],
        ],
      );
    case "chemistry":
      return pairs(
        "Что скрывают символы?",
        "Выберите обозначение элемента слева и его название справа. Соберите все четыре пары.",
        [
          ["Fe", "Железо"],
          ["Na", "Натрий"],
          ["Cu", "Медь"],
          ["Ag", "Серебро"],
        ],
      );
    case "geography":
      return pairs(
        "Путешествие по столицам",
        "Соедините каждую страну с её столицей. Вспомните, где на карте находится каждая страна.",
        [
          ["Австралия", "Канберра"],
          ["Канада", "Оттава"],
          ["Бразилия", "Бразилиа"],
          ["Турция", "Анкара"],
        ],
      );
    case "music":
      return pairs(
        "Итальянский за роялем",
        "Соберите пары из музыкальных терминов и их значений. Потом найдём эти пометки в нотах.",
        [
          ["forte", "Громко"],
          ["piano", "Тихо"],
          ["crescendo", "Постепенно громче"],
          ["diminuendo", "Постепенно тише"],
        ],
      );
    case "history":
      return phrase(
        "Восстановите хронологию",
        "Коснитесь событий в порядке от самого раннего к самому позднему.",
        [
          [
            "Расставьте события русской истории",
            "Крещение Руси | Ледовое побоище | Куликовская битва",
          ],
          [
            "Соберите маршрут по эпохам",
            "Античность | Средние века | Новое время",
          ],
          [
            "Что произошло раньше?",
            "Основание Петербурга | Отмена крепостного права | Первый полёт в космос",
          ],
        ],
      );
    case "creative":
      return phrase(
        "Как рождается чашка?",
        "Разложите этапы по порядку, от сырой глины до готового изделия.",
        [
          [
            "На гончарном круге",
            "Центровка | Раскрытие дна | Вытягивание стенок",
          ],
          ["Два обжига", "Сушка | Первый обжиг | Глазуровка | Второй обжиг"],
        ],
      );
    case "biology":
      return quiz(
        "Заглянем в клетку",
        "Разберитесь, за что отвечают три части клетки. К каждому ответу есть пояснение.",
        [
          [
            "Где в растительной клетке идёт фотосинтез?",
            "В хлоропластах",
            "В ядре",
            "В вакуоли",
            "Хлоропласты содержат хлорофилл, который помогает улавливать свет.",
          ],
          [
            "Что регулирует перенос веществ между клеткой и внешней средой?",
            "Клеточная мембрана",
            "Рибосома",
            "Ядрышко",
            "Мембрана избирательно пропускает вещества и отделяет содержимое клетки от среды.",
          ],
          [
            "Где собираются белки?",
            "На рибосомах",
            "В вакуолях",
            "В клеточной стенке",
            "Рибосома читает информацию с матричной РНК и соединяет аминокислоты.",
          ],
        ],
      );
  }
}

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

function coverSite(s: Site, preset: LessonTemplate): Site {
  const t: Template = lessonTemplates[preset];
  const site = makeSite(s.name, t.subject, t.theme);
  const custom = s.image.startsWith("pic:");
  Object.assign(site, {
    slug: s.slug,
    links: s.links,
    app: s.app,
    publicEmail: s.publicEmail,
    publicPhone: s.publicPhone,
    inquiry: s.inquiry,
    inquiryLabel: s.inquiryLabel,
    image: custom ? s.image : t.image,
    price: s.price,
    minutes: s.minutes,
    format: t.format || s.format,
    booking: s.booking,
    look: preset,
    shape: t.shape,
    background: t.background,
    accent: t.accent,
    font: t.font ?? site.font,
  });
  const hero = site.blocks[0];
  hero.title = t.title;
  hero.text = t.text;
  if (custom && s.blocks[0].alt) hero.alt = s.blocks[0].alt;
  return site;
}
// Thumbnail ids stay stable across SSR and hydration. Only the hero is rendered.
export function previewCover(preset: LessonTemplate) {
  const site = coverSite(makeSite("Анна Белова"), preset);
  site.blocks.splice(1, 0, { ...block("game", "game"), ...trialFor(preset) });
  return site;
}
export function startFrom(s: Site, preset: LessonTemplate): Site {
  const site = coverSite(s, preset);
  const [hero, about, lesson, faq, contact] = site.blocks;
  const game = section("game", { ...trialFor(preset), tone: "wash" });
  const steps = (title: string, items: [string, string][]) =>
    section("steps", {
      title,
      items: items.map(([title, text]) => ({ title, text })),
    });
  const cards = (title: string, items: [string, string][]) => ({
    ...steps(title, items),
    kind: "cards" as const,
  });
  const feature = (
    image: keyof typeof teacherPhotos,
    title: string,
    text: string,
    layout: Block["layout"] = "default",
  ) => section("feature", { image, title, text, layout, crop: "fill" });
  const extra = (title: string, text: string, minutes: number) =>
    section("course", {
      title,
      text,
      course: { minutes, price: s.price, format: site.format },
    });
  const fee = (title: string, text: string) => ({ ...lesson, title, text });
  const end = (title: string, text: string) => ({ ...contact, title, text });
  const page = (list: Block[]) => {
    const program = createPage(site, "program");
    program.blocks = [program.blocks[0], ...list, program.blocks.at(-1)!];
    site.pages = [program];
    return "page:" + program.id;
  };
  switch (preset) {
    case "school":
      site.blocks = [
        hero,
        game,
        cards("Что разберём на занятиях", [
          [
            "Арифметика",
            "Сравним дроби на рисунках, научимся считать проценты и прикидывать ответ.",
          ],
          [
            "Алгебра",
            "От уравнений на весах дойдём до систем и графиков функций.",
          ],
          [
            "Геометрия",
            "Будем строить чертежи и объяснять, почему доказательство работает.",
          ],
        ]),
        {
          ...about,
          title: "Как устроен урок",
          text: "Сначала вы показываете, где возник вопрос. Пробуем разные способы решения на общей доске, а в конце меняемся ролями. Вы объясняете ход решения, я задаю вопросы.",
        },
        fee(
          "Один на один",
          "Пришлите задачу, с которой застряли. На первом занятии разберём её и подберём несколько похожих для тренировки.",
        ),
        faq,
        end(
          "С чего начнём?",
          "Напишите, в каком классе учится ребёнок и какие темы хочется разобрать.",
        ),
      ];
      break;
    case "exam": {
      const destination = page([
        steps("От диагностики к экзамену", [
          [
            "Пробный вариант",
            "Пишем работу с таймером, разбираем ошибки и выбираем цель.",
          ],
          [
            "Базовые задания",
            "Повторяем уравнения, функции, геометрию и теорию вероятностей.",
          ],
          [
            "Задания с развёрнутым ответом",
            "Учимся обосновывать каждый шаг и оформлять решение.",
          ],
        ]),
        fee(
          "Подготовка по вашему плану",
          "Определим, какие темы уже даются легко, и распределим время между остальными.",
        ),
      ]);
      site.blocks = [
        hero,
        section("button", {
          title: "Посмотреть программу",
          destination,
          spacing: "tight",
          tone: "wash",
        }),
        game,
        fee(
          "Подготовка к экзамену",
          "Решаем задачи из разных частей варианта. Ведём список ошибок и возвращаемся к ним через неделю.",
        ),
        extra(
          "Разбор пробника",
          "Проверим ваш вариант и разберём задачи, на которых вы потеряли баллы.",
          45,
        ),
        faq,
        end(
          "Обсудим подготовку",
          "Расскажите о цели и последних результатах пробного экзамена.",
        ),
      ];
      break;
    }
    case "languages":
      site.blocks = [
        hero,
        game,
        feature(
          "street",
          "Один урок, одна ситуация",
          "Вместо списка слов берём реальную задачу. Сегодня уточняем маршрут в незнакомом городе, на следующей встрече тренируем разговор на стойке регистрации.",
          "reverse",
        ),
        cards("Разговорная практика", [
          ["Слышать", "Слушаем короткий диалог и замечаем полезные выражения."],
          ["Отвечать", "Меняем роли и разыгрываем разговор по-своему."],
          [
            "Запоминать",
            "После занятия вы получите свои фразы с примерами употребления.",
          ],
        ]),
        fee(
          "Персональный урок",
          "Соберём программу под путешествия, работу или повседневное общение.",
        ),
        extra(
          "Разговорная практика",
          "Полчаса диалога на выбранную тему. В конце встречи соберём новые выражения.",
          30,
        ),
        end(
          "Let’s talk",
          "Расскажите, в каких ситуациях вам сейчас не хватает английского.",
        ),
      ];
      break;
    case "primary":
      site.blocks = [
        hero,
        game,
        feature(
          "reading",
          "От букв к историям",
          "Чередуем чтение вслух со словесными играми. Обсуждаем героев и придумываем свою концовку.",
        ),
        fee(
          "Урок чтения",
          "Занимаемся один на один. Подберу рассказы и упражнения по интересам ребёнка. После урока обсудим, что повторить дома.",
        ),
        end(
          "Обсудим первый урок?",
          "Расскажите, в каком классе учится ребёнок и что пока даётся с трудом.",
        ),
      ];
      break;
    case "russian": {
      const plan = steps("План подготовки", [
        [
          "Изложение",
          "Научимся слышать главную мысль и сжимать текст без потери смысла.",
        ],
        [
          "Орфография и пунктуация",
          "Разберём правила на примерах, заведём тетрадь повторяющихся ошибок.",
        ],
        [
          "Сочинение",
          "Сформулируем тезис, подберём аргументы из текста и сделаем вывод.",
        ],
      ]);
      site.blocks = [
        hero,
        game,
        plan,
        fee(
          "Подготовка к ОГЭ",
          "Отработаем одно правило на коротких примерах, а потом применим его в целом тексте.",
        ),
        extra(
          "Проверка сочинения",
          "До урока вы присылаете работу, на встрече мы разбираем её по критериям и вместе редактируем текст.",
          30,
        ),
        faq,
        end(
          "Разберём ваш текст?",
          "Напишите, что вызывает вопросы. Можно начать с сочинения, изложения или тестовой части.",
        ),
      ];
      break;
    }
    case "coding": {
      const destination = page([
        steps("Собираем викторину", [
          [
            "Переменные и ввод",
            "Спросим имя игрока, сохраним его и напечатаем приветствие.",
          ],
          [
            "Условия и циклы",
            "Научим программу задавать вопросы, проверять ответы и считать очки.",
          ],
          [
            "Завершение проекта",
            "Придумаем вопросы и проверим разные варианты ответов.",
          ],
        ]),
        fee(
          "Практика по Python",
          "Пишем программу вместе. После занятия вы сможете запустить её на своём компьютере.",
        ),
      ]);
      site.blocks = [
        hero,
        game,
        section("button", {
          title: "Посмотреть программу",
          destination,
          spacing: "tight",
        }),
        feature(
          "desk",
          "Для начинающих",
          "Достаточно уметь пользоваться компьютером. На первом занятии настроим редактор и запустим короткую программу.",
          "reverse",
        ),
        fee(
          "Практика по Python",
          "Каждая тема сразу превращается в работающую часть вашей игры.",
        ),
        end(
          "Что хотите написать?",
          "Расскажите о своей идее и опыте. Вместе выберем задачу для первого занятия.",
        ),
      ];
      break;
    }
    case "creative":
      site.blocks = [
        hero,
        game,
        section("gallery", {
          title: "Что будем лепить",
          items: [
            { image: "glaze", title: "Вазы и кувшины", text: "" },
            { image: "claywork", title: "Чаша на круге", text: "" },
            { image: "vessels", title: "Чашка с блюдцем", text: "" },
          ],
        }),
        fee(
          "Индивидуальный урок лепки",
          "Выберем форму, слепим изделие и подготовим его к обжигу. Перед встречей обсудим стоимость материалов.",
        ),
        end(
          "Выберем день занятия?",
          "Напишите, что хочется сделать своими руками. Я подберу материалы к нашей встрече.",
        ),
      ];
      break;
    case "physics":
      site.blocks = [
        hero,
        game,
        steps("Из чего складывается решение", [
          [
            "Наблюдение",
            "Задаём вопрос и пробуем предсказать результат простого опыта.",
          ],
          [
            "Модель",
            "Рисуем схему, отмечаем известные величины и связываем их законом.",
          ],
          [
            "Проверка",
            "Смотрим на ответ, единицы измерения и сравниваем с наблюдением.",
          ],
        ]),
        fee(
          "Физика для 7–11 классов",
          "Приносите школьную задачу или интересный вопрос. Разберём модель и научимся применять её в другом условии.",
        ),
        faq,
        end(
          "Что хочется понять?",
          "Напишите класс и тему, которую стоит разобрать первой.",
        ),
      ];
      break;
    case "chemistry":
      site.blocks = [
        hero,
        game,
        feature(
          "lab",
          "Таблица как карта",
          "По положению элемента учимся предсказывать свойства и объяснять закономерности. Потренируемся составлять формулы и читать уравнения реакций.",
          "reverse",
        ),
        fee(
          "От теории к расчётам",
          "Отработаем школьные задачи на массу, количество вещества и состав смеси. Закрепим тему короткой самостоятельной работой.",
        ),
        faq,
        end(
          "Обсудим вашу задачу",
          "Пришлите тему и укажите, нужна ли подготовка к экзамену.",
        ),
      ];
      break;
    case "geography":
      site.blocks = [
        hero,
        game,
        feature(
          "coast",
          "О чём расскажет один снимок",
          "Проследим береговую линию и попробуем понять, где находится вода, как меняется рельеф и где удобнее построить дорогу.",
        ),
        fee(
          "Урок с картой и атласом",
          "Находим объекты по координатам, сопоставляем карты и учимся аргументировать ответ по данным.",
        ),
        end(
          "Куда отправимся?",
          "Напишите, какой раздел географии хотите изучить и к чему готовитесь.",
        ),
      ];
      break;
    case "history":
      site.blocks = [
        hero,
        game,
        feature(
          "columns",
          "Как читать эпоху",
          "Сравним здания на фотографиях и фрагменты источников. Разберём, о чём они могут рассказать, а о чём можно только предположить.",
          "reverse",
        ),
        fee(
          "История по источникам",
          "Разберём один исторический вопрос и построим ленту времени. В финале вы сформулируете собственный вывод.",
        ),
        faq,
        end(
          "Выберем первую тему",
          "Расскажите, какой период вызывает вопросы и для чего изучаете историю.",
        ),
      ];
      break;
    case "music":
      site.blocks = [
        hero,
        game,
        cards("С чего начинается музыка", [
          ["Ритм", "Освоим длительности, паузы и устойчивый пульс."],
          [
            "Чтение с листа",
            "Разберём фразы по нотам и сыграем каждой рукой отдельно.",
          ],
          [
            "Выразительность",
            "Найдём места, где мелодии нужно дать больше пространства.",
          ],
        ]),
        fee(
          "Фортепиано для взрослых",
          "За инструментом поработаем над удобной посадкой и звуком. Составим небольшой план домашних занятий.",
        ),
        end(
          "Что хочется сыграть?",
          "Расскажите о своём опыте и о том, есть ли у вас инструмент для занятий.",
        ),
      ];
      break;
    case "biology":
      site.blocks = [
        hero,
        game,
        feature(
          "cell",
          "Маленькие детали большой системы",
          "Зарисуем устройство клетки и разберём функции её частей. Свяжем работу клеток с процессами в организме.",
        ),
        fee(
          "Биология в схемах",
          "Подберём тему под школьный курс или экзамен. На встрече составим опорную схему и решим задачи по ней.",
        ),
        faq,
        end(
          "Выберем тему занятия",
          "Напишите класс и раздел биологии, в котором нужна помощь.",
        ),
      ];
      break;
  }
  return site;
}
