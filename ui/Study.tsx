"use client";
import { useState, useRef, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import GlassButton from "@/components/liquid-glass/glass-button";
import GlassTabs from "@/components/liquid-glass/glass-tabs";
import {
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  FolderOpen,
  Presentation,
  ImagePlus,
  Link2,
  Plus,
  UsersRound,
  X,
} from "lucide-react";
import { post, message, ApiError } from "../lib/client";
import { type AppRole } from "../lib/app-design";
import { shortDate, local } from "../lib/shared";
import {
  type Study,
  type Contents,
  type Homework,
  type Material,
  awaiting,
  studyPhotoUrl,
  taskNames,
} from "../lib/study-model";
import { Sheet, Alert } from "./Basics";
import "./study.css";

type Tab = "classroom" | "homework" | "materials";
type Props = {
  role: AppRole;
  workspace: string;
  zone: string;
  study: Study;
  tab: Tab;
  students?: { student: string; name: string }[];
  lessons: {
    id: string;
    student?: string;
    subject: string;
    begins: string;
    status: string;
  }[];
  refresh: () => Promise<void>;
  external?: string;
};
type Item = { key: "task" | "material" | "review" | "share"; id?: string };

export function StudyTabs({
  tab,
  change,
  teacher = false,
}: {
  tab: Tab;
  change: (tab: Tab) => void;
  teacher?: boolean;
}) {
  const options: { value: Tab; label: string }[] = [
    { value: "homework", label: "Задания" },
    { value: "materials", label: "Материалы" },
  ];
  if (teacher) options.unshift({ value: "classroom", label: "Уроки" });
  return (
    <div className="study-nav">
      <GlassTabs<Tab>
        aria-label="Учёба"
        size="lg"
        className="glass-segments"
        options={options}
        value={tab}
        onValueChange={change}
      />
    </div>
  );
}

function EntryBody({ item, family }: { item: Contents; family: boolean }) {
  return (
    <>
      {item.body && <p className="study-body">{item.body}</p>}
      {item.link && (
        <a
          href={item.link}
          target="_blank"
          rel="noreferrer"
          className="study-url"
        >
          <Link2 />
          {new URL(item.link).host}
          <ArrowUpRight />
        </a>
      )}
      {item.photos.length > 0 && (
        <div className="study-images">
          {item.photos.map((photo, index) => (
            <a
              key={photo}
              href={studyPhotoUrl(photo, family)}
              target="_blank"
              rel="noreferrer"
              aria-label={"Открыть фото " + (index + 1)}
            >
              <img
                src={studyPhotoUrl(photo, family)}
                alt={"Фото " + (index + 1)}
                loading="lazy"
              />
            </a>
          ))}
        </div>
      )}
    </>
  );
}

function Overlay({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  return createPortal(
    <div className="work study-overlay dark">
      <Sheet title={title} close={close}>
        {children}
      </Sheet>
    </div>,
    document.body,
  );
}

export function StudyPanel({
  role,
  workspace,
  zone,
  study,
  students = [],
  lessons,
  tab,
  refresh,
  external,
}: Props) {
  const [dialog, open] = useState<Item | null>(null);
  const [current, filter] = useState(""),
    [finished, archive] = useState(false);
  const [target, pick] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, wait] = useState(false),
    [error, warn] = useState("");
  const [note, notify] = useState("");
  const lock = useRef(false);
  const teacher = role === "teacher",
    family = !teacher;
  const as = teacher ? "owner" : "family";
  const { tasks, materials } = study,
    library = tab === "materials";
  const active = tasks.find((t) => t.id === dialog?.id);
  const resource = materials.find((m) => m.id === dialog?.id);
  const relevant = tasks.filter((t) => !current || t.student === current);
  const filtered = relevant
    .filter((t) => (t.status === "accepted") === finished)
    .sort((a, b) =>
      teacher
        ? Number(b.status === "submitted") - Number(a.status === "submitted")
        : 0,
    );
  const name = (id?: string) => students.find((s) => s.student === id)?.name;
  const date = (iso: string) => shortDate(local(iso, zone), "d MMM, HH:mm");
  const lessonName = (id: string) => lessons.find((l) => l.id === id);
  const label = zone === "Europe/Moscow" ? "МСК" : zone;
  const today = local(new Date().toISOString(), zone);
  const due = today
    .plus({ days: 3 })
    .set({ hour: 18, minute: 0 })
    .toFormat("yyyy-MM-dd'T'HH:mm");
  const close = () => {
    if (!lock.current) open(null);
  };
  function start(key: Item["key"], id?: string) {
    warn("");
    notify("");
    setPhotos([]);
    pick(current || (key === "task" ? students[0]?.student : "") || "");
    open({ key, id });
  }
  async function send(
    action: string,
    data: Record<string, unknown>,
    result: string,
    keep = false,
  ) {
    if (lock.current) return;
    lock.current = true;
    wait(true);
    warn("");
    try {
      await post(action, { ...data, workspace }, as);
      await refresh();
      if (!keep) open(null);
      if (action === "studyTask") archive(false);
      notify(result);
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) await refresh();
      warn(message(e));
    } finally {
      lock.current = false;
      wait(false);
    }
  }
  async function upload(files: File[]) {
    if (lock.current || !files.length) return;
    if (files.length + photos.length > 4) {
      warn("Можно добавить до четырёх фотографий.");
      return;
    }
    lock.current = true;
    wait(true);
    warn("");
    try {
      for (const file of files) {
        if (file.size > 6 * 1024 * 1024)
          throw new Error("Выберите фотографию до 6 МБ.");
        const r = await fetch("/api/study-photo?as=" + as, {
          method: "POST",
          body: file,
          headers: { "x-para-workspace": workspace },
        });
        const reply = await r.json();
        if (!r.ok || !reply.id)
          throw new Error(reply.error || "Не удалось загрузить фото");
        setPhotos((prev) => [...prev, reply.id]);
      }
    } catch (e) {
      warn(message(e));
    } finally {
      lock.current = false;
      wait(false);
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = {
      ...Object.fromEntries(new FormData(e.currentTarget)),
      photos,
    };
    if (dialog?.key === "task" || dialog?.key === "material") {
      const task = dialog.key === "task";
      return send(
        task ? "studyTask" : "studyMaterial",
        data,
        task ? "Задание появилось в дневнике ученика" : "Материал сохранён",
      );
    }
    if (!active) return;
    const outcome = (e.nativeEvent as SubmitEvent).submitter?.getAttribute(
      "value",
    );
    return send(
      teacher ? "studyReview" : "studySubmit",
      { ...data, id: active.id, version: active.version, outcome },
      teacher
        ? outcome === "accepted"
          ? "Работа принята"
          : "Работа возвращена с комментарием"
        : "Ответ передан на проверку",
    );
  }
  function fields(title: string, required = false) {
    return (
      <>
        <label className="w-label">
          {title}
          <textarea
            className="w-input"
            name="body"
            rows={4}
            maxLength={6000}
            required={required}
            placeholder={title}
          />
        </label>
        <label className="w-label">
          Ссылка
          <input
            type="url"
            name="link"
            className="w-input"
            maxLength={1000}
            placeholder="https://…"
          />
        </label>
        <div className="study-images">
          {photos.map((id, i) => (
            <div key={id}>
              <img alt={"Фото " + (i + 1)} src={studyPhotoUrl(id, family)} />
              <button
                type="button"
                aria-label={"Убрать фото " + (i + 1)}
                disabled={busy}
                onClick={() => setPhotos(photos.filter((p) => p !== id))}
              >
                <X />
              </button>
            </div>
          ))}
          {photos.length < 4 && (
            <label className="study-upload">
              <ImagePlus />
              Фото
              <input
                aria-label="Прикрепить фото"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={busy}
                multiple
                onChange={(e) => {
                  void upload(Array.from(e.target.files || []));
                  e.target.value = "";
                }}
              />
            </label>
          )}
        </div>
        <small className="w-hint">
          До 4 фото, каждое до 6 МБ · JPG, PNG или WebP
        </small>
      </>
    );
  }
  function creation(task: boolean) {
    return (
      <form className="w-stack" onSubmit={submit}>
        <label className="w-label">
          {task ? "Ученик" : "Кому открыть"}
          <select
            name="student"
            required={task}
            className="w-input"
            value={target}
            onChange={(e) => pick(e.target.value)}
          >
            {!task && <option value="">Пока только мне</option>}
            {students.map((c) => (
              <option key={c.student} value={c.student}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="w-label">
          Название
          <input
            name="title"
            className="w-input"
            maxLength={110}
            required
            placeholder={
              task ? "Например, задачи на проценты" : "Например, порядок слов"
            }
          />
        </label>
        {task && (
          <>
            <label className="w-label">
              Сдать до · {label}
              <input
                type="datetime-local"
                name="due"
                required
                className="w-input"
                defaultValue={due}
              />
            </label>
            <label className="w-label">
              Занятие
              <select
                key={target}
                className="w-input"
                name="lesson"
                defaultValue=""
              >
                <option value="">Без привязки к уроку</option>
                {lessons
                  .filter(
                    (l) =>
                      l.student === target &&
                      ["planned", "done"].includes(l.status),
                  )
                  .map((l) => (
                    <option key={l.id} value={l.id}>
                      {date(l.begins)} · {l.subject}
                    </option>
                  ))}
              </select>
            </label>
            {!!materials.length && (
              <label className="w-label">
                Материал из библиотеки
                <select name="material" className="w-input" defaultValue="">
                  <option value="">Без материала</option>
                  {materials.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </select>
                <small className="w-hint">
                  Ученик и приглашённый родитель увидят материал вместе с
                  заданием.
                </small>
              </label>
            )}
          </>
        )}
        {fields(task ? "Условие задания" : "Текст материала")}
        <Alert error={error} />
        <GlassButton
          type="submit"
          className="study-primary"
          material="tinted"
          disabled={busy}
        >
          {task ? "Отправить задание" : "Сохранить материал"}
        </GlassButton>
      </form>
    );
  }

  function details(task: Homework) {
    const attached = materials.find((m) => m.id === task.material);
    const lesson = task.lesson && lessonName(task.lesson);
    const review = teacher && task.status === "submitted";
    const canSubmit = role === "student" && awaiting(task);
    return (
      <>
        <div className="study-detail">
          <small>
            {[name(task.student), taskNames[task.status]]
              .filter(Boolean)
              .join(" · ")}
          </small>
          <b>
            Сдать до {date(task.due_at)} · {label}
          </b>
          {lesson && (
            <small>
              К уроку {date(lesson.begins)} · {lesson.subject}
            </small>
          )}
          <EntryBody item={task} family={family} />
        </div>
        {attached && (
          <div className="study-detail">
            <b>
              <FolderOpen /> {attached.title}
            </b>
            <EntryBody item={attached} family={family} />
          </div>
        )}
        {task.turns.map((turn) => (
          <div
            key={turn.version}
            className="study-detail"
            data-step={turn.outcome}
          >
            <b>
              {turn.outcome === "submitted"
                ? "Ответ ученика"
                : turn.outcome === "revision"
                  ? "Комментарий к доработке"
                  : "Работа принята"}
            </b>
            <small>
              {date(turn.created_at)} · {label}
              {turn.outcome === "submitted" &&
              Date.parse(turn.created_at) > Date.parse(task.due_at)
                ? " · После срока"
                : ""}
            </small>
            <EntryBody item={turn} family={family} />
          </div>
        ))}
        {review || canSubmit ? (
          <form key={task.version} className="w-stack" onSubmit={submit}>
            {fields(review ? "Комментарий ученику" : "Мой ответ", review)}
            <Alert error={error} />
            {review ? (
              <div className="w-flex wrap">
                <button
                  type="submit"
                  className="w-button bright"
                  disabled={busy}
                  value="accepted"
                >
                  Принять работу
                </button>
                <button
                  type="submit"
                  className="w-button"
                  disabled={busy}
                  value="revision"
                >
                  На доработку
                </button>
              </div>
            ) : (
              <GlassButton
                type="submit"
                className="study-primary"
                material="tinted"
                disabled={busy}
              >
                {task.status === "revision" ? "Сдать повторно" : "Сдать работу"}
              </GlassButton>
            )}
          </form>
        ) : (
          <>
            <Alert error={error} />
            <button type="button" className="w-button" onClick={close}>
              К списку заданий
            </button>
          </>
        )}
      </>
    );
  }
  function resourceView(item: Material) {
    return (
      <>
        <EntryBody item={item} family={family} />
        {teacher && (
          <>
            <h3>Доступ учеников</h3>
            <p className="w-hint">
              Приглашённый родитель видит те же материалы, что и ученик.
              Вложение в задание остаётся у получателя.
            </p>
            <div className="w-stack">
              {students.map((c) => {
                const shared = item.shared?.includes(c.student);
                const assigned = tasks.some(
                  (t) => t.material === item.id && t.student === c.student,
                );
                return (
                  <div key={c.student} className="study-access">
                    <span>{c.name}</span>
                    {assigned ? (
                      <small>В задании</small>
                    ) : (
                      <button
                        className="w-button"
                        disabled={busy}
                        onClick={() =>
                          send(
                            "studyShare",
                            {
                              id: item.id,
                              version: item.version,
                              student: c.student,
                              share: !shared,
                            },
                            shared
                              ? "Доступ закрыт"
                              : "Материал открыт ученику",
                            true,
                          )
                        }
                      >
                        {shared ? "Закрыть доступ" : "Открыть доступ"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            <Alert error={error} />
          </>
        )}
        <button type="button" className="w-button" onClick={close}>
          К материалам
        </button>
      </>
    );
  }
  return (
    <section
      className={"learn-box " + (teacher ? "learn-teacher" : "learn-family")}
      aria-label={library ? "Материалы" : "Домашние задания"}
    >
      <div className="learn-top">
        <h2>
          {library ? <FolderOpen /> : <BookOpen />}
          {library ? "Материалы" : "Домашние задания"}
        </h2>
        {teacher && (students.length > 0 || library) && (
          <GlassButton
            className="study-primary"
            material="tinted"
            icon={<Plus />}
            iconPosition="start"
            onClick={() => start(library ? "material" : "task")}
          >
            {library ? "Добавить материал" : "Задать работу"}
          </GlassButton>
        )}
      </div>
      {!library && (
        <div className="learn-listbar">
          {teacher && students.length > 0 && (
            <select
              aria-label="Фильтр по ученику"
              value={current}
              onChange={(e) => filter(e.target.value)}
            >
              <option value="">Все ученики</option>
              {students.map((c) => (
                <option key={c.student} value={c.student}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
          <div>
            <button
              type="button"
              aria-pressed={!finished}
              onClick={() => archive(false)}
            >
              В работе ·{" "}
              {relevant.filter((t) => t.status !== "accepted").length}
            </button>
            <button
              type="button"
              aria-pressed={finished}
              onClick={() => archive(true)}
            >
              Принятые ·{" "}
              {relevant.filter((t) => t.status === "accepted").length}
            </button>
          </div>
        </div>
      )}
      {note && (
        <p role="status" className="learn-note">
          <CheckCircle2 />
          {note}
        </p>
      )}
      {library ? (
        <>
          {!materials.length && !study.boards.length && (
            <p className="study-empty">
              {teacher
                ? "Сохраните текст, ссылку или фото. Можно открыть их отдельным ученикам или приложить к заданию."
                : "Репетитор пока не прислал материалы."}
            </p>
          )}
          {materials.map((m) => (
            <button
              type="button"
              key={m.id}
              className="study-item"
              onClick={() => start("share", m.id)}
            >
              <FileText />
              <span>
                <b>{m.title}</b>
                <small>
                  {[
                    m.body && "Текст",
                    m.link && "Ссылка",
                    m.photos.length > 0 && "Фото · " + m.photos.length,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </small>
              </span>
              {teacher && (
                <small>
                  <UsersRound />{" "}
                  {
                    new Set([
                      ...(m.shared || []),
                      ...tasks
                        .filter((t) => t.material === m.id)
                        .map((t) => t.student),
                    ]).size
                  }
                </small>
              )}
              <ChevronRight />
            </button>
          ))}
          {!!study.boards.length && (
            <>
              <h3>Доски занятий</h3>
              {study.boards.map((b) => (
                <a
                  href={
                    "/cabinet/" + (teacher ? "crm" : "learn") + "/board/" + b.id
                  }
                  key={b.id}
                  className="study-item"
                >
                  <Presentation />
                  <span>
                    <b>
                      {b.subject}
                      {teacher && " · " + name(b.student)}
                    </b>
                    <small>
                      {date(b.begins)} · {label}
                    </small>
                  </span>
                  <ChevronRight />
                </a>
              ))}
            </>
          )}
          {external && (
            <a
              href={external}
              target="_blank"
              rel="noreferrer"
              className="study-url"
            >
              <Link2 />
              Дополнительные материалы
              <ArrowUpRight />
            </a>
          )}
        </>
      ) : (
        <>
          {!filtered.length && (
            <p className="study-empty">
              {finished
                ? "Здесь будут принятые работы."
                : teacher
                  ? !students.length
                    ? "Добавьте ученика, чтобы выдать первое задание."
                    : "Задайте срок и отправьте работу ученику. Здесь появится его ответ."
                  : "Новых заданий пока нет."}
            </p>
          )}
          {filtered.map((task) => {
            const late = awaiting(task) && Date.parse(task.due_at) < Date.now();
            return (
              <button
                type="button"
                key={task.id}
                className="study-item"
                data-status={task.status}
                onClick={() => start("review", task.id)}
              >
                {teacher && <CalendarClock />}
                <span>
                  {teacher && <small>{name(task.student)}</small>}
                  <b>{task.title}</b>
                  <small data-late={late}>
                    <Clock />
                    {late ? "Срок прошёл · " : "До "}
                    {date(task.due_at)} · {label}
                  </small>
                </span>
                <em>{taskNames[task.status]}</em>
                <ChevronRight />
              </button>
            );
          })}
        </>
      )}
      {dialog && (
        <Overlay
          title={
            active?.title ||
            resource?.title ||
            (dialog.key === "task" ? "Новое задание" : "Новый материал")
          }
          close={close}
        >
          {dialog.key === "task" || dialog.key === "material" ? (
            creation(dialog.key === "task")
          ) : active ? (
            details(active)
          ) : resource ? (
            resourceView(resource)
          ) : (
            <p>Запись больше недоступна.</p>
          )}
        </Overlay>
      )}
    </section>
  );
}
