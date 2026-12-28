import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import {
  activityIssue,
  games,
  makeChallenge,
  minCards,
  maxCards,
  type Activity,
  type Card,
  type GameContent,
  type GameKind,
} from "../lib/activities";
import { Field } from "./Basics";

export function GameFields({
  game,
  edit,
}: {
  game: Activity;
  edit: (change: Partial<GameContent>, group?: string) => void;
}) {
  const { kind, cards } = game;
  const fixed = kind === "balance" || kind === "route";
  const problem = activityIssue(game);
  const max = maxCards(kind),
    min = minCards(kind);
  function update(i: number, values: Partial<Card>, field: string) {
    edit(
      {
        game: {
          ...game,
          cards: cards.map((c, j) => (j === i ? { ...c, ...values } : c)),
        },
      },
      "game-" + i + "-" + field,
    );
  }
  function reorder(index: number, offset: number) {
    const next = [...cards];
    const [item] = next.splice(index, 1);
    next.splice(index + offset, 0, item);
    edit({ game: { ...game, cards: next } });
  }
  const label =
    kind === "pairs" ? "Пара" : kind === "quiz" ? "Вопрос" : "Задание";
  return (
    <div className="ed-game-fields w-stack">
      <label className="w-label">
        Тип мини-игры
        <select
          className="w-input"
          value={kind}
          onChange={(e) =>
            edit(makeChallenge(e.currentTarget.value as GameKind))
          }
        >
          {Object.entries(games).map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <p className="w-hint">
        При смене игры появятся новые примеры и заголовок. Изменение можно
        отменить.
      </p>
      {fixed ? (
        <>
          <label className="w-label">
            Сложность
            <select
              className="w-input"
              value={game.level || "first"}
              onChange={(e) =>
                edit({
                  game: {
                    ...game,
                    level: e.currentTarget.value as Activity["level"],
                  },
                })
              }
            >
              <option value="first">
                {kind === "route"
                  ? "Простой путь с запасом шагов"
                  : "Базовые уравнения"}
              </option>
              <option value="second">
                {kind === "route"
                  ? "Только кратчайший путь"
                  : "Уравнения посложнее"}
              </option>
            </select>
          </label>
          <p className="w-hint">
            {kind === "route"
              ? "Три карты с препятствиями. При повторе маршрут отражается по горизонтали."
              : "В игре три уравнения. При повторе числа меняются."}
          </p>
        </>
      ) : (
        <>
          {kind === "phrase" && (
            <p className="w-hint">
              Введите правильный ответ по порядку. Для фраз и слогов отделяйте
              карточки знаком «|». Например, «средние века | новое время». В
              ответе может быть от 2 до 12 карточек.
            </p>
          )}
          {kind === "pairs" && (
            <p className="w-hint">
              Укажите от 2 до 6 пар. Правая колонка перемешается автоматически.
            </p>
          )}
          {cards.map((card, i) => (
            <div className="ed-game-card w-stack" key={i}>
              <div className="ed-game-header">
                <strong>
                  {label} {i + 1}
                </strong>
                <button
                  type="button"
                  disabled={i === 0}
                  aria-label={"Выше · " + label + " " + (i + 1)}
                  onClick={() => reorder(i, -1)}
                >
                  <ArrowUp />
                </button>
                <button
                  type="button"
                  disabled={i === cards.length - 1}
                  aria-label={"Ниже · " + label + " " + (i + 1)}
                  onClick={() => reorder(i, 1)}
                >
                  <ArrowDown />
                </button>
                <button
                  type="button"
                  disabled={cards.length <= min}
                  aria-label={"Удалить · " + label + " " + (i + 1)}
                  onClick={() =>
                    edit({
                      game: { ...game, cards: cards.filter((_, j) => i !== j) },
                    })
                  }
                >
                  <Trash2 />
                </button>
              </div>
              <Field
                title={kind === "pairs" ? "Слева" : "Вопрос"}
                value={card.front}
                maxLength={180}
                onChange={(e) => update(i, { front: e.target.value }, "front")}
              />
              <Field
                title={
                  kind === "pairs"
                    ? "Справа"
                    : kind === "phrase"
                      ? "Правильный порядок"
                      : "Верный ответ"
                }
                value={card.back}
                maxLength={240}
                onChange={(e) => update(i, { back: e.target.value }, "back")}
              />
              {kind === "quiz" && (
                <>
                  {([0, 1] as const).map((index) => (
                    <Field
                      key={index}
                      title={"Другой вариант " + (index + 1)}
                      value={card.other![index]}
                      maxLength={240}
                      onChange={(e) => {
                        const other: [string, string] = [...card.other!];
                        other[index] = e.target.value;
                        update(i, { other }, "other" + index);
                      }}
                    />
                  ))}
                  <label className="w-label">
                    Подсказка и разбор
                    <textarea
                      rows={3}
                      className="w-input"
                      value={card.hint || ""}
                      maxLength={300}
                      onChange={(e) =>
                        update(i, { hint: e.target.value }, "hint")
                      }
                    />
                  </label>
                </>
              )}
            </div>
          ))}
          {cards.length < max && (
            <button
              type="button"
              className="w-button quiet"
              onClick={() => {
                const card: Card = { front: "", back: "" };
                if (kind === "quiz") {
                  card.other = ["", ""];
                  card.hint = "";
                }
                edit({ game: { ...game, cards: [...cards, card] } });
              }}
            >
              <Plus />
              {kind === "pairs"
                ? "Добавить пару"
                : kind === "quiz"
                  ? "Добавить вопрос"
                  : "Добавить задание"}
            </button>
          )}
        </>
      )}
      {problem && (
        <p className="w-hint" role="status">
          {problem}
        </p>
      )}
      <p className="w-hint">
        Попробуйте игру в предпросмотре. Результат видит только посетитель,
        регистрация для игры не нужна.
      </p>
    </div>
  );
}
