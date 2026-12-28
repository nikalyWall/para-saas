"use client";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useCallback,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  ActivityIcon,
  ArrowRight,
  Check,
  Flag,
  Lightbulb,
  Minus,
  Plus,
  RotateCcw,
  Undo2,
  Bot,
  Trophy,
  X,
} from "lucide-react";
import {
  activityIssue,
  directions,
  equation,
  games,
  maze,
  order,
  partsOf,
  type Activity,
} from "../lib/activities";

type Result = (correct: boolean, message: string) => void;
type RoundProps = {
  game: Activity;
  round: number;
  seed: number;
  locked: boolean;
  respond: Result;
  resetMessage: () => void;
  showTip: boolean;
};
function Balance({
  game,
  round,
  seed,
  locked,
  respond,
  resetMessage,
  showTip,
}: RoundProps) {
  const [x, set] = useState(1);
  const { factor, offset, goal } = equation(
    round,
    game.level === "second",
    seed,
  );
  const sum = factor * x + offset,
    delta = sum - goal;
  const adjust = (v: number) => {
    resetMessage();
    set(v);
  };
  return (
    <>
      <div className="g-question g-formula">
        {factor === 1 ? "" : factor}x + {offset} = {goal}
      </div>
      <div
        className="g-scale"
        data-level={delta === 0}
        style={
          {
            "--tilt": Math.max(-12, Math.min(12, -delta * 2.6)) + "deg",
          } as CSSProperties
        }
        aria-hidden="true"
      >
        <div className="g-base" />
        <div className="g-arm">
          <span>
            <b>{sum}</b>
          </span>
          <i />
          <span>
            <b>{goal}</b>
          </span>
        </div>
      </div>
      <div className="g-variable">
        <button
          type="button"
          aria-label="Уменьшить x"
          disabled={locked || x <= 0}
          onClick={() => adjust(x - 1)}
        >
          <Minus />
        </button>
        <output>x = {x}</output>
        <button
          type="button"
          aria-label="Увеличить x"
          disabled={locked || x >= 12}
          onClick={() => adjust(x + 1)}
        >
          <Plus />
        </button>
      </div>
      <input
        type="range"
        aria-label="Значение x"
        min={0}
        max={12}
        value={x}
        disabled={locked}
        onChange={(e) => adjust(Number(e.target.value))}
      />
      {showTip && !locked && (
        <p className="g-tip">
          Вычтите {offset} из {goal}
          {factor > 1 ? " и разделите результат на " + factor : ""}.
        </p>
      )}
      {!locked && (
        <button
          type="button"
          className="g-check"
          onClick={() =>
            respond(
              delta === 0,
              delta === 0
                ? "Равновесие! Обе части равны " + goal + "."
                : delta < 0
                  ? "Левая чаша легче. Увеличьте x."
                  : "Левая чаша тяжелее. Уменьшите x.",
            )
          }
        >
          Проверить
        </button>
      )}
    </>
  );
}
function Quiz({ game, round, seed, locked, respond, showTip }: RoundProps) {
  const card = game.cards[round];
  const [chosen, pick] = useState(-1);
  const options = [card.back, ...card.other!];
  const ids = order(3, seed + round * 71 + 8, false);
  return (
    <>
      <div className="g-question">{card.front}</div>
      <div className="g-options">
        {ids.map((id, i) => (
          <button
            key={id}
            type="button"
            className="g-tile"
            data-state={
              chosen === id ? (id === 0 ? "right" : "wrong") : undefined
            }
            disabled={locked}
            onClick={() => {
              pick(id);
              respond(
                id === 0,
                id === 0
                  ? card.hint || "Верно!"
                  : "Пока нет. Попробуйте другой вариант.",
              );
            }}
          >
            <b>{["А", "Б", "В"][i]}</b>
            <span>{options[id]}</span>
            {chosen === id && (id === 0 ? <Check /> : <X />)}
          </button>
        ))}
      </div>
      {showTip && !locked && (
        <p className="g-tip">
          {card.hint || "Ответ начинается с «" + card.back[0] + "»."}
        </p>
      )}
    </>
  );
}
function Phrase({
  game,
  round,
  seed,
  locked,
  respond,
  resetMessage,
  showTip,
}: RoundProps) {
  const card = game.cards[round];
  const words = partsOf(card.back);
  const ids = order(words.length, seed + round * 19);
  if (ids.every((v, i) => words[v] === words[i])) ids.push(ids.shift()!);
  const [stack, change] = useState<number[]>([]);
  const modify = (next: number[]) => {
    resetMessage();
    change(next);
  };
  const wrong = stack.findIndex((v, i) => words[v] !== words[i]);
  const next = wrong < 0 ? stack.length : wrong;
  return (
    <>
      <div className="g-question">{card.front}</div>
      <div className="g-drop" aria-label="Ваш ответ">
        {stack.length === 0 && <span>Выберите первую карточку</span>}
        {stack.map((id) => (
          <button
            key={id}
            type="button"
            className="g-tile"
            disabled={locked}
            onClick={() => modify(stack.filter((i) => i !== id))}
          >
            {words[id]} <X />
          </button>
        ))}
      </div>
      <div className="g-words">
        {ids.map((id) => (
          <button
            type="button"
            className="g-tile"
            key={id}
            disabled={stack.includes(id) || locked}
            onClick={() => modify([...stack, id])}
          >
            {words[id]}
          </button>
        ))}
      </div>
      {showTip && !locked && (
        <p className="g-tip">
          {next === words.length
            ? "Все карточки на своих местах."
            : "На месте " +
              (next + 1) +
              " нужна карточка «" +
              words[next] +
              "»."}
        </p>
      )}
      {!locked && (
        <div className="g-actions">
          <button
            type="button"
            aria-label="Очистить ответ"
            className="g-control"
            disabled={!stack.length}
            onClick={() => modify([])}
          >
            <RotateCcw />
          </button>
          <button
            type="button"
            className="g-check"
            disabled={stack.length !== words.length}
            onClick={() => {
              respond(
                wrong === -1,
                wrong < 0
                  ? "Верный порядок!"
                  : "Проверьте карточку № " +
                      (wrong + 1) +
                      ". Нажмите на неё, чтобы убрать из ответа.",
              );
              if (wrong >= 0) change(stack.slice(0, wrong));
            }}
          >
            Проверить
          </button>
        </div>
      )}
    </>
  );
}
function Robot({
  game,
  round,
  seed,
  locked,
  respond,
  resetMessage,
  showTip,
}: RoundProps) {
  const map = useMemo(
    () => maze(round, game.level === "second", seed),
    [round, game.level, seed],
  );
  const [stack, change] = useState<number[]>([]);
  const [coords, walk] = useState([map.start]);
  const [running, run] = useState(false);
  const pos = coords[coords.length - 1];
  const modify = (next: number[]) => {
    walk([map.start]);
    change(next);
    resetMessage();
  };
  const busy = running || locked;
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(
      () => {
        const index = coords.length - 1;
        const next = map.step(pos, stack[index]);
        if (next === -1) {
          run(false);
          respond(
            false,
            "Шаг " +
              (index + 1) +
              " ведёт в препятствие или за край. Измените маршрут.",
          );
          return;
        }
        walk([...coords, next]);
        if (index === stack.length - 1) {
          run(false);
          respond(
            next === map.goal,
            next === map.goal
              ? "Финиш за " + stack.length + " шагов!"
              : "Робот остановился в стороне от флага. Исправьте маршрут.",
          );
        }
      },
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 40 : 240,
    );
    return () => clearTimeout(timer);
  }, [coords, running, stack, map, pos, respond]);
  return (
    <>
      <div className="g-robot" role="group" aria-label="Карта маршрута">
        {Array.from(map.tiles, (t, i) => (
          <span
            key={i}
            data-cell={t}
            data-passed={coords.includes(i)}
            data-at={i === pos}
            aria-label={
              "Строка " +
              (1 + Math.floor(i / map.w)) +
              ", столбец " +
              (1 + (i % map.w)) +
              (i === pos
                ? ", робот"
                : t === "#"
                  ? ", препятствие"
                  : t === "F"
                    ? ", флаг"
                    : "")
            }
          >
            {i === pos ? <Bot /> : t === "F" ? <Flag /> : t === "S" ? "•" : ""}
          </span>
        ))}
      </div>
      <div className="g-program" aria-label="Команды">
        {stack.length ? (
          stack.map((k, i) => (
            <button
              type="button"
              key={i}
              disabled={busy}
              aria-label={"Убрать команду " + (i + 1)}
              data-run={coords.length > i + 1}
              onClick={() => modify(stack.filter((_, j) => i !== j))}
            >
              {directions[k].symbol}
            </button>
          ))
        ) : (
          <span>Добавьте команды</span>
        )}
        <small>
          {stack.length} / {map.limit}
        </small>
      </div>
      <div className="g-arrows">
        {directions.map((d, i) => (
          <button
            className="g-tile"
            key={i}
            type="button"
            aria-label={"Шаг " + d.label.toLowerCase()}
            disabled={busy || stack.length >= map.limit}
            onClick={() => modify([...stack, i])}
          >
            {d.symbol}
          </button>
        ))}
        <button
          type="button"
          className="g-control"
          aria-label="Отменить шаг"
          disabled={busy || !stack.length}
          onClick={() => modify(stack.slice(0, -1))}
        >
          <Undo2 />
        </button>
      </div>
      {showTip && !locked && (
        <p className="g-tip">
          Начните так ·{" "}
          {map.shortest
            .slice(0, 3)
            .map((i) => directions[i].symbol)
            .join(" ")}
        </p>
      )}
      {!locked && (
        <div className="g-actions">
          <button
            type="button"
            aria-label="Сбросить команды"
            className="g-control"
            disabled={busy || !stack.length}
            onClick={() => modify([])}
          >
            <RotateCcw />
          </button>
          <button
            type="button"
            className="g-check"
            disabled={busy || !stack.length}
            onClick={() => {
              resetMessage();
              walk([map.start]);
              run(true);
            }}
          >
            {running ? "Выполняю…" : "Запустить"}
          </button>
        </div>
      )}
    </>
  );
}
function Pairs({
  game,
  seed,
  locked,
  respond,
  resetMessage,
  showTip,
}: RoundProps) {
  const [pick, select] = useState<{ side: number; i: number }>();
  const [done, match] = useState<number[]>([]);
  const [bad, fail] = useState<number>();
  const click = (side: number, i: number) => {
    if (!pick || pick.side === side) {
      resetMessage();
      fail(undefined);
      select(pick?.i === i ? undefined : { side, i });
      return;
    }
    if (i !== pick.i) {
      fail(i);
      respond(false, "Эти карточки из разных пар. Попробуйте ещё раз.");
      return;
    }
    fail(undefined);
    resetMessage();
    match([...done, i]);
    select(undefined);
    if (done.length + 1 === game.cards.length)
      respond(true, "Вы собрали все пары!");
  };
  return (
    <>
      <div className="g-pairs">
        {[0, 1].map((side) => (
          <div key={side}>
            {(side
              ? order(game.cards.length, seed)
              : game.cards.map((_, i) => i)
            ).map((i) => (
              <button
                type="button"
                key={i}
                className="g-tile"
                aria-pressed={pick?.side === side && pick.i === i}
                data-state={
                  done.includes(i)
                    ? "right"
                    : bad === i && side !== pick?.side
                      ? "wrong"
                      : undefined
                }
                disabled={locked || done.includes(i)}
                onClick={() => click(side, i)}
              >
                {game.cards[i][side ? "back" : "front"]}
                {done.includes(i) && <Check />}
              </button>
            ))}
          </div>
        ))}
      </div>
      <p className="g-count" aria-live="polite">
        Найдено пар · {done.length} из {game.cards.length}
      </p>
      {showTip && !locked && (
        <p className="g-tip">
          {pick
            ? "Пара для «" +
              game.cards[pick.i][pick.side ? "back" : "front"] +
              "» — «" +
              game.cards[pick.i][pick.side ? "front" : "back"] +
              "»."
            : "Нажмите на карточку, чтобы увидеть её пару."}
        </p>
      )}
    </>
  );
}

export type PlayProps = {
  game: Activity;
  contact: string;
  onContact?: () => void;
};
export function TrialGame({ game, contact, onContact }: PlayProps) {
  const [round, nextRound] = useState(0);
  const [seed, replay] = useState(0);
  const [hint, tip] = useState(false);
  const [result, say] = useState<{ right: boolean; message: string }>();
  const [retries, miss] = useState(0);
  const [tips, used] = useState(0);
  const head = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(false);
  useLayoutEffect(() => {
    const el = head.current;
    if (!moveFocus.current || !el) return;
    moveFocus.current = false;
    el.focus({ preventScroll: true });
    const rect = el.getBoundingClientRect();
    if (rect.top < 0 || rect.bottom > innerHeight)
      el.scrollIntoView({ block: "nearest" });
  }, [round, seed]);
  const respond: Result = useCallback((right, message) => {
    if (!right) miss((n) => n + 1);
    say({ right, message });
  }, []);
  const problem = activityIssue(game);
  if (problem) return <div className="t-game g-panel">{problem}</div>;
  const total = game.kind === "pairs" ? 1 : game.cards.length || 3;
  const done = round === total,
    locked = !!result?.right;
  const Body = {
    balance: Balance,
    phrase: Phrase,
    pairs: Pairs,
    route: Robot,
    quiz: Quiz,
  }[game.kind];
  const next = (index: number) => {
    moveFocus.current = true;
    nextRound(index);
    say(undefined);
    tip(false);
  };

  return (
    <div
      className="t-game g-panel"
      ref={head}
      role="group"
      tabIndex={-1}
      aria-label={games[game.kind]}
      data-game={game.kind}
      data-finish={done}
    >
      {done ? (
        <div className="g-done">
          <div className="g-trophy">
            <Trophy />
          </div>
          <b role="status">
            {retries === 0 && tips === 0
              ? "С первого раза!"
              : "Задание пройдено"}
          </b>
          <span>
            {game.kind === "pairs"
              ? "Пар собрано · " + game.cards.length
              : "Раундов пройдено · " + total}
          </span>
          <p>
            Ошибок · {retries}　Подсказок · {tips}
          </p>
          {contact &&
            (onContact ? (
              <button className="g-check" type="button" onClick={onContact}>
                Обсудить занятие <ArrowRight />
              </button>
            ) : (
              <a className="g-check" href={"#part-" + contact}>
                Обсудить занятие <ArrowRight />
              </a>
            ))}
          <button
            type="button"
            className="g-again"
            onClick={() => {
              replay((x) => x + 1);
              miss(0);
              used(0);
              next(0);
            }}
          >
            <RotateCcw />
            Сыграть ещё раз
          </button>
        </div>
      ) : (
        <>
          <div className="g-top">
            <span>
              <ActivityIcon />
              {games[game.kind]}
            </span>
            {total > 1 && (
              <small>
                {round + 1} / {total}
              </small>
            )}
          </div>
          {total > 1 && (
            <div className="g-path">
              {Array.from({ length: total }, (_, i) => (
                <span
                  data-fill={round > i || (locked && round === i)}
                  data-current={round === i}
                  key={i}
                />
              ))}
            </div>
          )}
          <Body
            key={seed + "." + round}
            game={game}
            round={round}
            seed={seed}
            locked={locked}
            respond={respond}
            resetMessage={() => say(undefined)}
            showTip={hint}
          />
          <div className="g-status" role="status" aria-live="polite">
            {result && (
              <p data-correct={locked}>
                {locked ? <Check /> : <X />}
                {result.message}
              </p>
            )}
          </div>
          {locked ? (
            <button
              type="button"
              className="g-check"
              onClick={() => next(round + 1)}
            >
              {round === total - 1 ? "Мой результат" : "Дальше"} <ArrowRight />
            </button>
          ) : (
            <button
              type="button"
              className="g-tip-button"
              aria-pressed={hint}
              onClick={() => {
                if (!hint) used((t) => t + 1);
                tip(!hint);
              }}
            >
              <Lightbulb />
              {hint ? "Скрыть подсказку" : "Подсказка"}
            </button>
          )}
        </>
      )}
    </div>
  );
}
