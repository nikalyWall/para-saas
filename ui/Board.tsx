"use client";
import {
  memo,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import {
  Circle,
  Download,
  Eraser,
  Minus,
  Pencil,
  Square,
  Trash2,
  Type,
  Undo2,
  SlidersHorizontal,
  Check,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  Hand,
} from "lucide-react";
import RangeSlider from "@/components/liquid-glass/controls/RangeSlider";
import Switch from "@/components/liquid-glass/controls/Switch";
import {
  type Mark,
  type Shape,
  type DrawTool,
  inkColors,
} from "../lib/classroom-model";
import type { AppRole } from "../lib/app-design";
import { Sheet } from "./Basics";

type Tool = DrawTool | "eraser";
const tools = [
  ["pen", Pencil, "Карандаш"],
  ["line", Minus, "Линия"],
  ["rect", Square, "Прямоугольник"],
  ["ellipse", Circle, "Эллипс"],
  ["text", Type, "Текст"],
  ["eraser", Eraser, "Ластик"],
] as const;
const shades = [
  "Чернила",
  "Синий",
  "Зелёный",
  "Красный",
  "Фиолетовый",
  "Оранжевый",
];
type Op =
  | { op: "clear"; confirm: true }
  | { op: "remove"; id: string }
  | { op: "draw"; id: string; shape: Shape };

const levels = [1, 1.5, 2, 3, 4];
const whole = { x: 600, y: 360, level: 0 };
const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

// Keep text inside the paper, including long labels entered near an edge.
// Rendering uses the same SVG nodes for interaction and the PNG download.
const BoardText = memo(function BoardText({ shape: s }: { shape: Shape }) {
  const size = 28 + s.width * 2;
  const step = Math.ceil(size * 1.2);
  const ctx =
    typeof document === "undefined"
      ? null
      : document.createElement("canvas").getContext("2d");
  if (ctx) ctx.font = size + "px Arial, sans-serif";
  const measure = (v: string) =>
    ctx?.measureText(v).width ?? v.length * size * 0.6;
  const lines: string[] = [];
  let line = "";
  for (const word of (s.label || "").split(/\s+/)) {
    if (line && measure(line + " " + word) > 1152) {
      lines.push(line);
      line = "";
    }
    if (line) line += " ";
    for (const letter of word) {
      if (measure(line + letter) > 1152) {
        lines.push(line);
        line = "";
      }
      line += letter;
    }
  }
  if (line) lines.push(line);
  const length = Math.max(...lines.map(measure), 0);
  const x = Math.max(12, Math.min(s.points[0], 1184 - length));
  const y = Math.max(
    size + 8,
    Math.min(s.points[1], 710 - step * (lines.length - 1) - size / 4),
  );
  return (
    <text fill={s.color} fontFamily="Arial, sans-serif" fontSize={size}>
      {lines.map((part, i) => (
        <tspan key={i} x={x} y={y + i * step}>
          {part}
        </tspan>
      ))}
    </text>
  );
});

function RenderShape({ shape: s }: { shape: Shape }) {
  const [x, y, a, b] = s.points;
  const stroke = {
    stroke: s.color,
    strokeWidth: s.width,
    fill: "none",
    strokeLinecap: "round",
    strokeLinejoin: "round",
  } as const;
  switch (s.tool) {
    case "pen":
      return s.points.length === 2 ? (
        <circle cx={x} cy={y} r={s.width / 2} fill={s.color} />
      ) : (
        <polyline {...stroke} points={s.points.join(" ")} />
      );
    case "line":
      return <line {...stroke} x1={x} y1={y} x2={a} y2={b} />;
    case "rect":
      return (
        <rect
          {...stroke}
          x={Math.min(x, a)}
          y={Math.min(y, b)}
          width={Math.abs(a - x)}
          height={Math.abs(b - y)}
          rx="2"
        />
      );
    case "ellipse":
      return (
        <ellipse
          {...stroke}
          cx={(x + a) / 2}
          cy={(y + b) / 2}
          rx={Math.abs(x - a) / 2}
          ry={Math.abs(y - b) / 2}
        />
      );
    case "text":
      return <BoardText shape={s} />;
  }
}

function saveBoard(svg: SVGSVGElement) {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("viewBox", "0 0 1200 720");
  copy.setAttribute("width", "1200");
  copy.setAttribute("height", "720");
  const asset = new Blob([new XMLSerializer().serializeToString(copy)], {
    type: "image/svg+xml;charset=utf-8",
  });
  const url = URL.createObjectURL(asset);
  const image = new Image();
  image.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 2400;
    canvas.height = 1440;
    canvas.getContext("2d")?.drawImage(image, 0, 0, 2400, 1440);
    URL.revokeObjectURL(url);
    const a = document.createElement("a");
    a.href = canvas.toDataURL();
    a.download = "Пара — доска.png";
    a.click();
  };
  image.onerror = () => URL.revokeObjectURL(url);
  image.src = url;
}

type PendingMark = Mark & { seq?: number };
export function Board({
  role,
  marks,
  send,
  archived = false,
  sequence = 0,
}: {
  role: AppRole;
  marks: Mark[];
  send: (op: Op) => Promise<{ seq?: number } | false>;
  archived?: boolean;
  sequence?: number;
}) {
  const [tool, choose] = useState<Tool>("pen"),
    [color, paint] = useState(inkColors[role === "student" ? 1 : 0]);
  const [width, weight] = useState(4),
    [showGrid, grid] = useState(true);
  const [options, toggle] = useState(false),
    [clear, ask] = useState(false);
  const [big, expand] = useState(false);
  const [view, setView] = useState(whole);
  const [hand, setHand] = useState(false);
  const pan = useRef<{
    pointer: number;
    cx: number;
    cy: number;
    left: number;
    top: number;
    ratio: number;
  } | null>(null);
  const scale = levels[view.level];
  const [aspect, setAspect] = useState(5 / 3);
  const vw = Math.min(1200, Math.max(1200, 720 * aspect) / scale);
  const vh = Math.min(720, Math.max(720, 1200 / aspect) / scale);
  const cx = clamp(view.x, vw / 2, 1200 - vw / 2);
  const cy = clamp(view.y, vh / 2, 720 - vh / 2);
  // A portrait phone can use additional height as soon as the paper is
  // magnified. The shared coordinates stay in the original 1200×720 space.
  useLayoutEffect(() => {
    const paper = ref.current?.parentElement;
    if (!big || !paper) {
      setAspect(5 / 3);
      return;
    }
    const measure = () =>
      setAspect(
        paper.clientWidth && paper.clientHeight
          ? paper.clientWidth / paper.clientHeight
          : 5 / 3,
      );
    const observer = new ResizeObserver(measure);
    observer.observe(paper);
    measure();
    return () => observer.disconnect();
  }, [big]);
  function zoom(level: number) {
    if (level < 0 || level >= levels.length) return;
    setView({ x: cx, y: cy, level });
    setHand(level > 0);
  }
  function changeSize(value: boolean) {
    expand(value);
    setView(whole);
    setHand(false);
    pan.current = null;
  }
  const [draft, draw] = useState<Shape | null>(null),
    [pending, update] = useState<PendingMark[]>([]);
  const [label, write] = useState(""),
    [position, place] = useState<number[] | null>(null);
  const [hint, say] = useState("");
  const ref = useRef<SVGSVGElement>(null);
  const active = useRef<{ shape: Shape; pointer: number } | null>(null);
  const readOnly = archived || role === "parent";
  const recent = marks.findLast((m) => m.author === role);
  const seen = new Set(marks.map((m) => m.id));
  // A teacher can clear an acknowledged drawing before the author receives
  // the next poll. Retire the optimistic stroke once that poll covers its seq.
  const waiting = (p: PendingMark) =>
    !seen.has(p.id) && (p.seq === undefined || p.seq > sequence);
  const live = [...marks, ...pending.filter(waiting)];
  useEffect(() => {
    if (!pending.length) return;
    const ids = new Set(marks.map((m) => m.id));
    const done = (p: PendingMark) =>
      ids.has(p.id) || (p.seq !== undefined && p.seq <= sequence);
    if (pending.some(done)) update((items) => items.filter((p) => !done(p)));
  }, [marks, pending, sequence]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector("dialog[open]"))
        changeSize(false);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const coords = (e: PointerEvent<SVGSVGElement>) => {
    const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      e.currentTarget.getScreenCTM()!.inverse(),
    );
    return [
      Math.max(0, Math.min(1200, Math.round(point.x))),
      Math.max(0, Math.min(720, Math.round(point.y))),
    ];
  };
  async function commit(shape: Shape) {
    const id = crypto.randomUUID();
    update((items) => [...items, { author: role, shape, id }]);
    const receipt = await send({ op: "draw", shape, id });
    if (!receipt) update((items) => items.filter((item) => item.id !== id));
    else
      update((items) =>
        items.map((item) =>
          item.id === id ? { ...item, seq: receipt.seq } : item,
        ),
      );
  }
  function start(e: PointerEvent<SVGSVGElement>) {
    if (!e.isPrimary || e.button !== 0 || active.current || pan.current) return;
    if (hand) {
      const matrix = e.currentTarget.getScreenCTM();
      if (!matrix) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      pan.current = {
        cx: e.clientX,
        cy: e.clientY,
        left: cx,
        top: cy,
        pointer: e.pointerId,
        ratio: 1 / matrix.a,
      };
      return;
    }
    if (readOnly) return;
    say("");
    if (tool === "eraser") {
      const id = (e.target as Element)
        .closest("g[data-mark]")
        ?.getAttribute("data-mark");
      if (!id) return;
      if (
        role === "teacher" ||
        marks.some((m) => m.id === id && m.author === role)
      )
        void send({ op: "remove", id });
      else say("Можно стирать только свои записи");
      return;
    }
    const p = coords(e);
    if (tool === "text") {
      write("");
      place(p);
      return;
    }
    const shape: Shape = {
      tool,
      color,
      width,
      points: tool === "pen" ? p : [...p, ...p],
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    active.current = { shape, pointer: e.pointerId };
    draw(shape);
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const offset = pan.current;
    if (offset && offset.pointer === e.pointerId) {
      setView({
        x: clamp(
          offset.left + (offset.cx - e.clientX) * offset.ratio,
          vw / 2,
          1200 - vw / 2,
        ),
        y: clamp(
          offset.top + (offset.cy - e.clientY) * offset.ratio,
          vh / 2,
          720 - vh / 2,
        ),
        level: view.level,
      });
      return;
    }
    const v = active.current;
    if (!v || v.pointer !== e.pointerId) return;
    const p = coords(e),
      s = v.shape,
      pts = s.points;
    if (pts.at(-1) === p[1] && pts.at(-2) === p[0]) return;
    if (s.tool === "pen" && pts.length >= 2048) {
      void commit(s);
      v.shape = { ...s, points: [...pts.slice(-2), ...p] };
    } else
      v.shape = {
        ...s,
        points: [...(s.tool === "pen" ? pts : pts.slice(0, 2)), ...p],
      };
    draw(v.shape);
  }
  function finish(e: PointerEvent<SVGSVGElement>) {
    if (pan.current?.pointer === e.pointerId) {
      pan.current = null;
      return;
    }
    if (active.current?.pointer !== e.pointerId) return;
    if (e.type === "pointerup") {
      move(e);
      void commit(active.current.shape);
    }
    active.current = null;
    draw(null);
  }
  return (
    <section
      className={"class-board" + (big ? " is-big" : "")}
      aria-label="Общая доска"
    >
      <div className="board-head">
        {big ? (
          <div
            className="board-tools board-zoom"
            role="group"
            aria-label="Масштаб"
          >
            <button
              type="button"
              aria-label="Мельче"
              title="Мельче"
              disabled={view.level === 0}
              onClick={() => zoom(view.level - 1)}
            >
              <ZoomOut />
            </button>
            <button
              type="button"
              aria-label="Показать всю доску"
              title="Показать всю доску"
              disabled={view.level === 0}
              onClick={() => zoom(0)}
            >
              {scale * 100}%
            </button>
            <button
              type="button"
              aria-label="Крупнее"
              title="Крупнее"
              disabled={view.level === levels.length - 1}
              onClick={() => zoom(view.level + 1)}
            >
              <ZoomIn />
            </button>
            {!readOnly && (
              <button
                type="button"
                aria-label="Перемещать доску"
                title="Перемещать доску"
                aria-pressed={hand}
                disabled={!view.level}
                onClick={() => setHand(!hand)}
              >
                <Hand />
              </button>
            )}
          </div>
        ) : (
          <strong>Общая доска</strong>
        )}
        {!readOnly && (
          <div
            className="board-tools"
            role="group"
            aria-label="Инструменты доски"
          >
            {tools.map(([key, Icon, title]) => (
              <button
                type="button"
                aria-label={title}
                title={title}
                key={key}
                aria-pressed={!hand && tool === key}
                onClick={() => {
                  setHand(false);
                  choose(key);
                  say("");
                }}
              >
                <Icon />
              </button>
            ))}
          </div>
        )}
        <div className="board-tools">
          {!readOnly && (
            <button
              type="button"
              aria-label="Отменить мою запись"
              title="Отменить мою запись"
              disabled={!recent || pending.length > 0}
              onClick={() => recent && send({ op: "remove", id: recent.id })}
            >
              <Undo2 />
            </button>
          )}
          <button
            type="button"
            aria-label="Настроить доску"
            title="Настроить доску"
            onClick={() => toggle(true)}
          >
            <SlidersHorizontal />
          </button>
          {role !== "parent" && (
            <button
              type="button"
              title="Скачать PNG"
              aria-label="Скачать доску"
              onClick={() => ref.current && saveBoard(ref.current)}
            >
              <Download />
            </button>
          )}
          {!readOnly && role === "teacher" && (
            <button
              type="button"
              title="Очистить доску"
              aria-label="Очистить доску"
              disabled={!live.length}
              onClick={() => ask(true)}
            >
              <Trash2 />
            </button>
          )}
          <button
            type="button"
            title={big ? "Свернуть" : "Увеличить"}
            aria-label={big ? "Свернуть доску" : "Увеличить доску"}
            onClick={() => changeSize(!big)}
          >
            {big ? <Minimize2 /> : <Maximize2 />}
          </button>
        </div>
      </div>
      <div className="board-paper">
        <svg
          ref={ref}
          className="class-sheet"
          viewBox={[cx - vw / 2, cy - vh / 2, vw, vh].join(" ")}
          style={
            big
              ? {
                  width: "min(100cqw," + (100 * vw) / vh + "cqh)",
                  aspectRatio: String(vw / vh),
                }
              : undefined
          }
          aria-label="Поле общей доски"
          role="img"
          data-tool={hand ? "pan" : readOnly ? "view" : tool}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={finish}
          onPointerCancel={finish}
          onLostPointerCapture={finish}
        >
          <defs>
            <pattern
              id="grid"
              width="32"
              height="32"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="2" cy="2" r="1.5" fill="#c6d1df" />
            </pattern>
          </defs>
          <rect width="1200" height="720" fill="#fff" />
          {showGrid && <rect width="1200" height="720" fill="url(#grid)" />}
          {live.map((m) => (
            <g key={m.id} data-author={m.author} data-mark={m.id}>
              <RenderShape shape={m.shape} />
            </g>
          ))}
          {draft && <RenderShape shape={draft} />}
        </svg>
      </div>
      <div className="board-foot">
        {!readOnly && (
          <div className="ink-colors" role="group" aria-label="Цвет пера">
            {inkColors.map((c, i) => (
              <button
                type="button"
                key={c}
                title={shades[i]}
                aria-label={shades[i]}
                style={{ backgroundColor: c }}
                aria-pressed={color === c}
                onClick={() => {
                  setHand(false);
                  paint(c);
                  if (tool === "eraser") choose("pen");
                }}
              >
                {color === c && <Check />}
              </button>
            ))}
          </div>
        )}
        <small role="status">
          {hand
            ? "Перетащите доску для просмотра"
            : readOnly
              ? "Только просмотр"
              : hint ||
                (pending.length
                  ? "Сохраняем…"
                  : tool === "text"
                    ? "Нажмите в месте для текста"
                    : tool === "eraser"
                      ? "Нажмите на линию"
                      : "Рисуйте мышью, пальцем или стилусом")}
        </small>
      </div>
      {options && (
        <Sheet title="Настройки доски" close={() => toggle(false)}>
          <div className="class-options dark">
            {!readOnly && (
              <RangeSlider
                theme="dark"
                label="Толщина линии"
                value={width}
                onChange={weight}
                min={1}
                max={16}
                color="#6aabff"
              />
            )}
            <Switch
              theme="dark"
              label="Сетка на доске"
              checked={showGrid}
              onChange={grid}
            />
          </div>
          <button className="w-button bright" onClick={() => toggle(false)}>
            Готово
          </button>
        </Sheet>
      )}
      {position && (
        <Sheet title="Текст на доске" close={() => place(null)}>
          <form
            className="w-stack"
            onSubmit={(e) => {
              e.preventDefault();
              if (!label.trim()) return;
              void commit({
                tool: "text",
                points: position,
                color,
                width,
                label: label.trim(),
              });
              place(null);
            }}
          >
            <input
              autoFocus
              required
              placeholder="Введите текст"
              value={label}
              onChange={(e) => write(e.target.value)}
              aria-label="Текст"
              maxLength={160}
              className="w-input"
            />
            <button className="w-button bright" disabled={!label.trim()}>
              Добавить на доску
            </button>
          </form>
        </Sheet>
      )}
      {clear && (
        <Sheet title="Очистить всю доску?" close={() => ask(false)}>
          <p>
            Записи исчезнут у всех участников. Восстановить их не получится.
          </p>
          <div className="w-flex wrap">
            <button
              className="w-button danger"
              onClick={async () => {
                if (await send({ op: "clear", confirm: true })) ask(false);
              }}
            >
              Очистить у всех
            </button>
            <button className="w-button" onClick={() => ask(false)}>
              Отмена
            </button>
          </div>
        </Sheet>
      )}
    </section>
  );
}
