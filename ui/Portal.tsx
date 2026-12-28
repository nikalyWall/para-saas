"use client";
import GlassButton from "@/components/liquid-glass/glass-button";
import { EmotionCat } from "../app/EmotionCat";
import { useEffect, useState, useRef } from "react";
import {
  BookOpen,
  Smartphone,
  Video,
  CalendarDays,
  CalendarPlus,
  Check,
  Clock3,
  MessageCircle,
  RefreshCw,
  Settings,
  ArrowUpRight,
} from "lucide-react";
import {
  shortDate,
  local,
  meetingName,
  duration,
  type Meeting,
} from "../lib/shared";
import { post, message, ApiError } from "../lib/client";
import { Logo, Sheet, Exit, Alert } from "./Basics";
import { StudyPanel, StudyTabs } from "./Study";
import type { Study } from "../lib/study-model";
import { roomLink } from "../lib/classroom-model";
import { appUrl, type AppView } from "../lib/app-design";
import { RegisterApp, InstallButton } from "./Install";
import { BotPanel, Thread } from "./FamilyTools";
import { Times } from "./Times";
import "./portal.css";
type Entry = {
  id: string;
  subject: string;
  begins: string;
  ends: string;
  minutes: number;
  fact: number;
  status: string;
  meeting: Meeting;
  reply: string;
  proposal: string | null;
  proposed_by_me: boolean;
  place: string;
  version: number;
};
export type Diary = Data;
type Data = {
  app: AppView | null;
  workspace: string;
  student: string;
  teacher: string;
  role: "student" | "parent";
  subject: string;
  now: string;
  zone: string;
  homework: string;
  study: Study;
  lessons: Entry[];
  options: Meeting[];
  starts: string[];
  minutes: number;
  botReady: boolean;
  linked: boolean;
};
type Popup = "settings" | "book" | "move" | "cancel" | "history";
const historyReplace = (key: string) =>
  window.history.replaceState(null, "", "#" + key);
export function Portal({ initial }: { initial: Data }) {
  const [s, set] = useState(initial);
  const [tab, display] = useState<"homework" | "materials">("homework");
  const [modal, toggle] = useState<Popup | null>(null),
    [active, choose] = useState<Entry>();
  const [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [notice, notify] = useState("");
  const [start, pick] = useState(""),
    [meeting, mode] = useState(s.options[0]);
  const timer = useRef<ReturnType<typeof setTimeout>>(null);
  const student = s.role === "student";
  const fmt = (iso: string) =>
    shortDate(local(iso, s.zone), "ccc, d MMMM в HH:mm");
  const time = Date.parse(s.now);
  const ahead = s.lessons
    .filter(
      (v) =>
        ["planned", "request"].includes(v.status) && Date.parse(v.ends) > time,
    )
    .reverse();
  const history = s.lessons.filter(
    (l) => !ahead.includes(l) && !["expired", "declined"].includes(l.status),
  );
  const settled = history.filter((l) => l.status === "done");
  const missed = history.filter((l) => l.status === "absent").length;
  function open(which: Popup | null, l?: Entry) {
    if (busy) return;
    toggle(which);
    warn("");
    choose(l);
    pick("");
    mode(s.options[0]);
  }
  function toast(text: string) {
    notify(text);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => notify(""), 3500);
  }
  function problem(e: unknown) {
    if (e instanceof ApiError && [401, 403].includes(e.status)) {
      location.reload();
      return;
    }
    warn(message(e));
  }
  async function load() {
    try {
      const data = await post<Data>("portal", {}, "family");
      if (
        data.workspace !== s.workspace ||
        data.role !== s.role ||
        data.student !== s.student ||
        data.teacher !== s.teacher
      ) {
        location.reload();
        return;
      }
      set(data);
    } catch (e) {
      problem(e);
    }
  }
  useEffect(() => {
    const sync = () => {
      const key = location.hash.slice(1);
      if (key === "history") open(key);
      if (key === "materials" || key === "homework") display(key);
      if (
        ["homework", "schedule", "classroom", "chat", "materials"].includes(key)
      )
        requestAnimationFrame(() =>
          document.getElementById(key)?.scrollIntoView(),
        );
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  useEffect(() => {
    const refresh = () => {
      if (!document.hidden && !busy && !modal) load();
    };
    const t = setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [busy, modal]);
  useEffect(() => {
    const reset = (e: PageTransitionEvent) => {
      if (e.persisted) location.reload();
    };
    window.addEventListener("pageshow", reset);
    return () => {
      window.removeEventListener("pageshow", reset);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);
  async function act(action: string, note: string, l?: Entry) {
    if (busy) return;
    wait(true);
    warn("");
    try {
      await post(
        action,
        {
          id: l?.id,
          version: l?.version,
          start,
          meeting,
          workspace: s.workspace,
        },
        "family",
      );
      toggle(null);
      await load();
      toast(note);
    } catch (e) {
      problem(e);
      if (e instanceof ApiError && e.status === 409) await load();
    } finally {
      wait(false);
    }
  }
  function row(l: Entry) {
    const request = l.status === "request";
    return (
      <article className="w-card f-lesson" key={l.id}>
        <div className="w-flex spread wrap">
          <span className="f-date">
            <Clock3 />
            {fmt(l.begins)}
          </span>
          <span className="w-hint">
            {request
              ? "Ожидает подтверждения"
              : l.reply === "yes"
                ? "Подтверждено"
                : "В расписании"}
          </span>
        </div>
        <h2>{l.subject}</h2>
        <p>
          {meetingName(l.meeting)} · {duration(l.minutes)}
        </p>
        {l.status === "planned" && l.meeting === "online" && (
          <GlassButton
            asChild
            material="tinted"
            icon={<Video />}
            iconPosition="start"
          >
            <a
              className="w-button bright f-class para-main-action"
              href={roomLink(l.id, true)}
            >
              {student ? "Перейти в класс" : "Наблюдать за уроком"}
            </a>
          </GlassButton>
        )}
        {!!l.place && l.place !== "Класс в «Паре»" && (
          <p>
            {/^https:\/\//i.test(l.place) && l.meeting === "online" ? (
              <a
                href={l.place}
                target="_blank"
                rel="noopener noreferrer"
                className="w-link"
              >
                Открыть урок <ArrowUpRight />
              </a>
            ) : (
              l.place
            )}
          </p>
        )}
        {l.proposal && (
          <div className="f-offer">
            <p>
              {l.proposed_by_me
                ? "Предложили перенос"
                : "Предложено другое время"}{" "}
              · {fmt(l.proposal)}
            </p>
            {student && !l.proposed_by_me && (
              <div className="w-flex wrap">
                <button
                  className="w-button bright"
                  disabled={busy}
                  onClick={() => act("move", "Перенос подтверждён", l)}
                >
                  Согласиться
                </button>
                <button
                  className="w-button"
                  disabled={busy}
                  onClick={() => act("keep", "Время сохранено", l)}
                >
                  Оставить как было
                </button>
              </div>
            )}
          </div>
        )}
        {student && (
          <div className="f-actions w-flex wrap">
            {!request && l.reply !== "yes" && !l.proposal && (
              <button
                className="w-button bright"
                disabled={busy}
                onClick={() => act("yes", "Участие подтверждено", l)}
              >
                <Check />
                Подтвердить
              </button>
            )}
            {!l.proposal &&
              s.starts.length > 0 &&
              Date.parse(l.begins) > time && (
                <button className="w-button" onClick={() => open("move", l)}>
                  Перенести
                </button>
              )}
            {Date.parse(l.begins) > time && (
              <button
                className="w-button quiet"
                onClick={() => open("cancel", l)}
              >
                Отменить
              </button>
            )}
          </div>
        )}
      </article>
    );
  }
  return (
    <main className="work">
      <RegisterApp role="learn" enabled={!!s.app} />
      <div className="family">
        <header className="w-flex spread">
          <Logo />
          <div className="w-flex">
            {s.app && (
              <a
                className="w-icon"
                aria-label="Приложение"
                href={appUrl(s.app)}
              >
                <Smartphone />
              </a>
            )}
            <a href="#chat" className="w-icon" aria-label="К чату">
              <MessageCircle />
            </a>
            <button
              className="w-icon"
              aria-label="Обновить"
              onClick={() => {
                warn("");
                load();
              }}
            >
              <RefreshCw />
            </button>
            <button
              className="w-icon"
              aria-label="Настройки"
              onClick={() => open("settings")}
            >
              <Settings />
            </button>
          </div>
        </header>
        <div className="f-name">
          <div>
            <p>{student ? "Кабинет ученика" : "Кабинет родителя"}</p>
            <h1>{s.student}</h1>
            <p>
              {s.teacher} · {s.subject}
            </p>
          </div>
          <EmotionCat mood="happy" />
        </div>
        {!modal && <Alert error={error} />}
        <div className="f-grid">
          <div className="w-stack" id="classroom">
            <div className="w-flex spread wrap" id="schedule">
              <h2>
                <CalendarDays /> Занятия
              </h2>
              {student && s.starts.length > 0 && (
                <GlassButton
                  material="tinted"
                  className="w-button"
                  onClick={() => open("book")}
                  icon={<CalendarPlus />}
                  iconPosition="start"
                >
                  Записаться
                </GlassButton>
              )}
            </div>
            <p className="w-hint">
              Время преподавателя ·{" "}
              {s.zone === "Europe/Moscow" ? "Москва" : s.zone}
            </p>
            {ahead.length ? (
              ahead.map(row)
            ) : (
              <p className="w-card">Пока нет запланированных уроков.</p>
            )}
            <section className="w-card w-stack">
              <h2>Посещаемость</h2>
              <p>
                Проведено занятий · {settled.length}
                <br />
                Пропуски · {missed}
              </p>
              <button
                className="w-link"
                type="button"
                onClick={() => open("history")}
              >
                Дневник занятий <ArrowUpRight />
              </button>
            </section>
          </div>
          <div className="w-stack">
            <div className="w-card w-stack" id="homework">
              <div id="materials">
                <StudyTabs
                  tab={tab}
                  change={(next) => {
                    if (next !== "classroom") {
                      display(next);
                      historyReplace(next);
                    }
                  }}
                />
              </div>
              <StudyPanel
                role={s.role}
                workspace={s.workspace}
                zone={s.zone}
                lessons={s.lessons}
                study={s.study}
                tab={tab}
                refresh={load}
                external={s.app?.materials}
              />
              {tab === "homework" && s.homework && (
                <div className="w-stack">
                  <h2>
                    <BookOpen />
                    Домашнее задание
                  </h2>
                  <p className="f-task">{s.homework}</p>
                </div>
              )}
            </div>

            <div className="w-card" id="chat">
              <Thread who={s.role} workspace={s.workspace} />
            </div>
          </div>
        </div>
      </div>
      {modal && (
        <Sheet
          title={
            {
              settings: "Настройки",
              move: "Предложить перенос",
              cancel: "Отменить запись?",
              book: "Записаться на урок",

              history: "Дневник занятий",
            }[modal]
          }
          close={() => open(null)}
        >
          <Alert error={error} />
          {modal === "settings" && (
            <>
              {s.app && <InstallButton />}
              {student && (
                <BotPanel
                  workspace={s.workspace}
                  available={s.botReady}
                  connected={s.linked}
                  family
                  reload={load}
                />
              )}
              <p className="w-hint">
                Для повторного входа потребуется новое приглашение
                преподавателя.
              </p>
              <Exit family workspace={s.workspace} />
            </>
          )}
          {modal === "cancel" && active && (
            <>
              <p>
                {active.subject} · {fmt(active.begins)}. Время снова станет
                свободным.
              </p>
              <button
                className="w-button danger"
                disabled={busy}
                onClick={() => act("cancel", "Запись отменена", active)}
              >
                Отменить запись
              </button>
            </>
          )}
          {(modal === "book" || modal === "move") && (
            <>
              <p>
                {modal === "book"
                  ? s.subject + " · " + duration(s.minutes)
                  : "Урок останется в расписании до подтверждения переноса."}
              </p>
              <Times
                starts={s.starts}
                start={start}
                pick={pick}
                zone={s.zone}
                meeting={meeting}
                onMeeting={mode}
                options={modal === "book" ? s.options : undefined}
              />
              {modal === "book" && (
                <p className="w-hint">
                  Резерв действует 30 минут. Преподаватель подтвердит заявку.
                </p>
              )}
              <button
                className="w-button bright"
                disabled={busy || !start}
                onClick={() =>
                  modal === "move"
                    ? act("propose", "Время предложено", active)
                    : act("apply", "Заявка отправлена")
                }
              >
                {modal === "move" ? "Предложить время" : "Отправить заявку"}
              </button>
            </>
          )}
          {modal === "history" && (
            <>
              {!history.length && <p>Здесь появится история занятий.</p>}
              {history.map((l) => (
                <div key={l.id} className="f-log">
                  <b>
                    {fmt(l.begins)} · {l.subject}
                  </b>
                  <p>
                    {l.status === "done"
                      ? "Проведено · " + duration(l.fact)
                      : l.status === "absent"
                        ? "Пропуск"
                        : l.status === "cancel"
                          ? "Отменено"
                          : "Без отметки"}
                  </p>
                </div>
              ))}
            </>
          )}
        </Sheet>
      )}
      {notice && (
        <div className="f-toast" role="status">
          {notice}
        </div>
      )}
    </main>
  );
}
