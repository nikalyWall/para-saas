// Trial activities run entirely on the visitor's device. No sign-in, score log or network.
export const games = {
  balance: "Весы с уравнениями",
  phrase: "Собрать по порядку",
  pairs: "Найти пары",
  route: "Маршрут робота",
  quiz: "Викторина с разбором",
} as const;
export type GameKind = keyof typeof games;
export type Card = {
  front: string;
  back: string;
  other?: [string, string];
  hint?: string;
};
export type Activity = {
  kind: GameKind;
  level?: "first" | "second";
  cards: Card[];
};
export type GameContent = { title: string; text: string; game: Activity };
export function makeChallenge(kind: GameKind): GameContent {
  switch (kind) {
    case "balance":
      return {
        title: "Сможете уравнять весы?",
        text: "Меняйте значение x, пока обе чаши не окажутся на одном уровне. Начните с простого уравнения.",
        game: { kind, level: "first", cards: [] },
      };
    case "route":
      return {
        title: "Доставьте робота к флагу",
        text: "Соберите маршрут из стрелок и запустите программу. Обойдите препятствия за отведённое число шагов.",
        game: { kind, level: "first", cards: [] },
      };
    case "pairs":
      return {
        title: "Найдите пары",
        text: "Выберите слово и его перевод. Если ошибётесь, попробуйте ещё раз.",
        game: {
          kind,
          cards: [
            { front: "river", back: "река" },
            { front: "valley", back: "долина" },
            { front: "island", back: "остров" },
            { front: "lake", back: "озеро" },
          ],
        },
      };
    case "phrase":
      return {
        title: "Закажите кофе в Лондоне",
        text: "Соберите реплику по словам. Нажмите на слово в ответе, чтобы вернуть его обратно.",
        game: {
          kind,
          cards: [
            {
              front: "Попросите чашку кофе.",
              back: "Could I have a coffee please?",
            },
            {
              front: "Попросите добавить молоко.",
              back: "Can you add some milk?",
            },
            { front: "Спросите, сколько это стоит.", back: "How much is it?" },
          ],
        },
      };
    case "quiz":
      return {
        title: "Короткая разминка",
        text: "Сначала выберите свой ответ. Потом разберём, как проверить решение.",
        game: {
          kind,
          cards: [
            {
              front: "Чему равна четверть часа?",
              back: "15 минут",
              other: ["20 минут", "25 минут"],
              hint: "Разделите 60 минут на четыре равные части.",
            },
            {
              front: "Сколько дней в трёх неделях?",
              back: "21",
              other: ["14", "28"],
              hint: "В каждой неделе семь дней. Умножьте семь на три.",
            },
            {
              front: "Что больше половины?",
              back: "3/4",
              other: ["1/3", "2/5"],
              hint: "В трёх четвертях есть две четверти и ещё одна.",
            },
          ],
        },
      };
  }
}

export const partsOf = (s: string) =>
  s
    .trim()
    .split(s.includes("|") ? /\s*\|\s*/ : /\s+/u)
    .filter(Boolean);
export const minCards = (kind: GameKind) => (kind === "pairs" ? 2 : 1);
export const maxCards = (kind: GameKind) => (kind === "pairs" ? 6 : 8);
export function activityIssue(g?: Activity) {
  if (!g) return "Выберите мини-игру";
  if (g.kind === "balance" || g.kind === "route") return "";
  if (g.cards.length < minCards(g.kind) || g.cards.length > maxCards(g.kind))
    return "Проверьте количество заданий";
  const norm = (s: string) => s.trim().normalize("NFC");
  if (
    g.kind === "pairs" &&
    ["front", "back"].some(
      (k) =>
        new Set(g.cards.map((c) => norm(c[k as "front" | "back"]))).size !==
        g.cards.length,
    )
  )
    return "У каждой карточки должна быть своя пара";
  for (const card of g.cards) {
    if (!norm(card.front) || !norm(card.back))
      return "Заполните все карточки мини-игры";
    if (g.kind === "phrase") {
      const parts = partsOf(card.back);
      if (parts.length < 2 || parts.length > 12 || new Set(parts).size < 2)
        return "В задании нужно от 2 до 12 слов или фрагментов, хотя бы два разных";
    }
    if (g.kind === "quiz") {
      const options = [card.back, ...(card.other || [])].map(norm);
      if (options.some((t) => !t) || new Set(options).size !== 3)
        return "Укажите три разных варианта ответа";
    }
  }
  return "";
}

// Deterministic first render for SSR and for the static export. A replay gets a new order.
export function order(n: number, seed: number, shuffleRequired = true) {
  const a = Array.from({ length: n }, (_, i) => i);
  let x = (seed + 0x6d2b79f5) >>> 0;
  for (let i = n - 1; i > 0; i--) {
    x = (x + 0x6d2b79f5) >>> 0;
    let v = Math.imul(x ^ (x >>> 15), 1 | x);
    v ^= v + Math.imul(v ^ (v >>> 7), 61 | v);
    const j = Math.floor((((v ^ (v >>> 14)) >>> 0) / 4294967296) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  if (shuffleRequired && n > 1 && a.every((v, i) => i === v))
    a.push(a.shift()!);
  return a;
}
export function equation(round: number, advanced: boolean, seed: number) {
  const x = 2 + ((round * 3 + seed * 5 + (advanced ? 5 : 2)) % 10);
  const factor = (advanced ? 3 : 1) + round;
  const offset = advanced ? 3 + round * 2 + (seed % 3) : round * 2 + 2;
  return { factor, offset, goal: factor * x + offset, solution: x };
}
export const directions = [
  { dx: 0, dy: -1, label: "Вверх", symbol: "↑" },
  { dx: 1, dy: 0, label: "Вправо", symbol: "→" },
  { dx: 0, dy: 1, label: "Вниз", symbol: "↓" },
  { dx: -1, dy: 0, label: "Влево", symbol: "←" },
] as const;

export const routes = [
  ["..#..", "....F", "S.#.."],
  ["S.#.F", "#.#..", "....#"],
  ["...#F", ".#.#.", "S#..."],
  ["S.#..", "#...#", "..#..", ".###F"],
  ["#...F", "..###", ".#...", "...#S"],
  ["S#...", "...#.", "##.#.", "F..#."],
];
export function maze(round: number, advanced: boolean, seed: number) {
  const rows = routes[(round % 3) + (advanced ? 3 : 0)];
  const w = rows[0].length;
  const tiles = rows
    .map((s) => (seed % 2 ? [...s].reverse().join("") : s))
    .join("");
  const start = tiles.indexOf("S"),
    goal = tiles.indexOf("F");
  const step = (pos: number, i: number) => {
    const m = directions[i];
    if (!m) return -1;
    const x = (pos % w) + m.dx,
      y = Math.floor(pos / w) + m.dy;
    const next = y * w + x;
    return x < 0 || x >= w || y < 0 || y >= rows.length || tiles[next] === "#"
      ? -1
      : next;
  };
  const queue = [start],
    paths = new Map<number, number[]>([[start, []]]);
  for (const at of queue) {
    if (at === goal) break;
    directions.forEach((_, i) => {
      const next = step(at, i);
      if (next < 0 || paths.has(next)) return;
      paths.set(next, [...paths.get(at)!, i]);
      queue.push(next);
    });
  }
  const shortest = paths.get(goal)!;
  return {
    tiles,
    w,
    start,
    goal,
    step,
    shortest,
    limit: shortest.length + (advanced ? 0 : 2),
  };
}
