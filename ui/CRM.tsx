"use client";
import GlassButton from "@/components/liquid-glass/glass-button";
import { useState, useEffect, useRef } from "react";
import {
  Search,
  Smartphone,
  Video,
  Settings,
  Plus,
  PanelTop,
  MessageCircle,
  ArrowUpRight,
  RefreshCw,
} from "lucide-react";
import { App, Avatar, useApp } from "../app/common";
import { Modal } from "../app/forms";
import { Schedule, Requests, Roster, Ledger } from "../app/views";
import { useScheduleSelection } from "../app/Schedule";
import { Finder, SearchKeys, useFinderShortcut } from "../app/Finder";
import { Logo, Nav, StudioDay, type Look } from "../practice/Studio";
import { post, message, ApiError } from "../lib/client";
import { type State, shortDate, local } from "../lib/shared";
import { InquiryInbox, type InquiryRow } from "./InquiryInbox";
import { StudyPanel, StudyTabs } from "./Study";
import type { Study } from "../lib/study-model";
import { roomLink } from "../lib/classroom-model";
import { appUrl, type AppView } from "../lib/app-design";
import { RegisterApp } from "./Install";
import { FamilyDialog, SettingsView } from "./CRMSettings";
export type Dashboard = State & {
  app?: AppView | null;
  study: Study;
  inquiries: InquiryRow[];
  grants: {
    student: string;
    role: "student" | "parent";
    kind: "invite" | "session";
  }[];
  last: { student: string; body: string; sender: string; created_at: string }[];
};
const screens = {
  today: "Сегодня",
  week: "Расписание",
  requests: "Заявки",
  students: "Ученики",
  ledger: "Табель",
  settings: "Настройки",
  chats: "Сообщения",
  classroom: "Мой класс",
  homework: "Мой класс",
  materials: "Мой класс",
};
export const looks = {
  glass: "Стекло",
  mint: "Мята",
  tempo: "Ритм",
  dusk: "Вечер",
};

export function CRM({ initial }: { initial: Dashboard }) {
  const [s, set] = useState(initial),
    [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [info, notice] = useState("");
  const [look, setLook] = useState<Look>("glass");
  const [page, open] = useState<keyof typeof screens>("today");
  const [modal, dialog] = useState({ type: "", id: "" });
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(null);
  const generation = useRef(0),
    working = useRef(false),
    heading = useRef<HTMLHeadingElement>(null);
  const calendar = useScheduleSelection();
  const user = s.me.id;
  const toReview = s.study.tasks.filter((t) => t.status === "submitted").length;
  const pending = s.inquiries.filter((q) => q.status === "new").length;
  function toast(text: string) {
    notice(text);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => notice(""), 3200);
  }
  function show(type: string, id = "") {
    warn("");
    dialog({ type, id });
  }
  function go(name: string, day = "") {
    if (!Object.hasOwn(screens, name)) return;
    if (name === "week") calendar.openDay(day);
    show("");
    open(name as keyof typeof screens);
    const hash = "#" + name;
    if (location.hash !== hash) history.pushState(null, "", hash);
    window.scrollTo({ top: 0, behavior: "instant" });
    requestAnimationFrame(() =>
      heading.current?.focus({ preventScroll: true }),
    );
  }
  function denied(e: unknown) {
    if (e instanceof ApiError) {
      if (e.status === 401) location.replace("/login?to=crm");
      if (e.status === 403) location.reload();
    }
  }
  async function load() {
    const n = ++generation.current;
    try {
      const data = await post<Dashboard>("dashboard", { workspace: user });
      if (n === generation.current) {
        if (data.plan !== s.plan) {
          location.reload();
          return;
        }
        set(data);
      }
    } catch (e) {
      warn(message(e));
      denied(e);
    }
  }
  async function run(
    action: string,
    data: Record<string, unknown> = {},
    note?: string,
  ) {
    if (working.current) return;
    working.current = true;
    wait(true);
    warn("");
    try {
      const r = await post(action, { ...data, workspace: user });
      if (!["preview", "copy", "thread"].includes(action)) {
        if (!["grant", "revoke", "bind", "unlink"].includes(action)) show("");
        await load();
        if (note) toast(note);
      }
      return r;
    } catch (e) {
      warn(message(e));
      if (e instanceof ApiError && e.status === 401) denied(e);
      if (e instanceof ApiError && e.status === 409) await load();
    } finally {
      working.current = false;
      wait(false);
    }
  }
  function choose(k: Look) {
    document.documentElement.dataset.look = k;
    setLook(k);
    try {
      localStorage.setItem("para-look:" + user, k);
    } catch {}
  }
  useEffect(() => {
    try {
      const k = localStorage.getItem("para-look:" + user);
      if (k && Object.hasOwn(looks, k)) choose(k as Look);
    } catch {}
    function sync() {
      const name = location.hash.slice(1) || "today";
      if (Object.hasOwn(screens, name)) open(name as keyof typeof screens);
      dialog({ type: "", id: "" });
    }
    sync();
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);
  useEffect(() => {
    function refresh() {
      if (!document.hidden && !working.current && !modal.type) load();
    }
    const timer = setInterval(refresh, 30000);
    const restored = (e: PageTransitionEvent) => {
      if (e.persisted) location.reload();
    };
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("pageshow", restored);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("pageshow", restored);
    };
  }, [modal.type]);
  useFinderShortcut(!modal.type, () => show("finder"));
  const day = local(s.now, s.zone);
  const action =
    page === "students"
      ? "Добавить ученика"
      : page === "ledger"
        ? "Внести оплату"
        : "Добавить урок";
  function primary() {
    if (page === "students" || !s.cards.length) show("student");
    else if (page === "ledger") show("pay");
    else
      show(
        "create",
        page === "week" && !calendar.week ? calendar.selected : "",
      );
  }
  const links = (
    <div className="crm-links">
      {s.app && (
        <a aria-label="Приложение" title={s.app.name} href={appUrl(s.app)}>
          <Smartphone />
        </a>
      )}
      <a aria-label="Мой сайт" title="Мой сайт" href="/studio">
        <PanelTop />
      </a>
      {
        <button
          aria-label="Сообщения"
          title="Сообщения"
          onClick={() => go("chats")}
        >
          <MessageCircle />
        </button>
      }
      <button
        aria-label="Настройки"
        title="Настройки"
        onClick={() => go("settings")}
      >
        <Settings />
      </button>
    </div>
  );
  return (
    <App.Provider value={{ s, run, show, go, page, busy, error, toast, load }}>
      <RegisterApp role="crm" enabled={!!s.app} />
      <div className="try-app crm-live">
        <a className="studio-skip" href="#studio-main">
          К содержанию
        </a>
        <div className="studio-frame" data-teacher="true">
          <div className="studio-rail">
            <Logo />
            <Nav teacher extra={pending} learning />
            <div className="rail-foot">
              {links}
              <a
                href="/account"
                title="Аккаунт и тариф"
                aria-label="Аккаунт и тариф"
                className="studio-profile"
              >
                <Avatar name={s.me.name} />
              </a>
            </div>
          </div>
          <main className="studio-main" id="studio-main">
            <div className="studio-utility">
              <Logo />
              <button
                type="button"
                className="desk-search"
                aria-label="Быстрый поиск"
                onClick={() => show("finder")}
              >
                <Search />
                <span>Найти ученика или урок</span>
                <SearchKeys />
              </button>
              <div className="crm-mobile">{links}</div>
            </div>
            <header className="studio-heading">
              <div>
                <small>
                  <span className="day-full">
                    {day.toFormat("cccc, d MMMM")}
                  </span>
                  <span className="day-short">
                    {shortDate(day, "ccc, d MMM")}
                  </span>{" "}
                  <i />{" "}
                  <span>
                    {day.toFormat("HH:mm")}{" "}
                    {s.zone === "Europe/Moscow" ? "МСК" : s.zone}
                  </span>
                </small>
                <h1 tabIndex={-1} ref={heading}>
                  {screens[page]}
                </h1>
              </div>
              {["today", "week", "students", "ledger"].includes(page) && (
                <GlassButton
                  material="tinted"
                  type="button"
                  className="primary"
                  onClick={primary}
                  icon={<Plus />}
                  iconPosition="start"
                >
                  {!s.cards.length ? "Добавить ученика" : action}
                </GlassButton>
              )}
            </header>
            {error && !modal.type && (
              <div className="error" role="alert">
                {error}{" "}
                <button
                  type="button"
                  onClick={() => {
                    warn("");
                    load();
                  }}
                >
                  Обновить
                </button>
              </div>
            )}
            {page === "today" && toReview > 0 && (
              <button
                type="button"
                className="crm-inquiry-notice"
                onClick={() => go("homework")}
              >
                <ArrowUpRight />
                Работы на проверку · {toReview}
              </button>
            )}
            {page === "today" && pending > 0 && (
              <button
                type="button"
                className="crm-inquiry-notice"
                onClick={() => go("requests")}
              >
                <MessageCircle />
                Заявки без выбора времени · {pending}
                <ArrowUpRight />
              </button>
            )}
            {page === "today" ? (
              <StudioDay look={look} />
            ) : page === "week" ? (
              <div className="try-work">
                <Schedule calendar={calendar} />
              </div>
            ) : page === "students" ? (
              <div className="try-work">
                <Roster />
              </div>
            ) : page === "requests" ? (
              <div className="stack try-work">
                <InquiryInbox rows={s.inquiries} />
                {(!s.inquiries.length || s.lessons.some((l) => l.source)) && (
                  <Requests />
                )}
              </div>
            ) : page === "ledger" ? (
              <div className="try-work">
                <Ledger />
              </div>
            ) : page === "classroom" ||
              page === "homework" ||
              page === "materials" ? (
              <div className="stack">
                <StudyTabs tab={page} change={go} teacher />
                {page !== "classroom" ? (
                  <StudyPanel
                    role="teacher"
                    students={s.cards}
                    workspace={user}
                    zone={s.zone}
                    lessons={s.lessons}
                    study={s.study}
                    tab={page}
                    refresh={load}
                  />
                ) : (
                  <div className="panel stack">
                    <div className="spread">
                      <h2>Онлайн-уроки</h2>
                      <GlassButton
                        material="tinted"
                        className="primary"
                        onClick={primary}
                        icon={<Plus />}
                        iconPosition="start"
                      >
                        {s.cards.length ? "Добавить урок" : "Добавить ученика"}
                      </GlassButton>
                    </div>
                    {!s.lessons.some(
                      (l) => l.meeting === "online" && l.status === "planned",
                    ) && (
                      <p>
                        Запланируйте онлайн-урок и отправьте ученику приглашение
                        из его карточки. Здесь появится вход в класс с доской.
                      </p>
                    )}
                    {s.lessons
                      .filter(
                        (l) => l.meeting === "online" && l.status === "planned",
                      )
                      .sort((a, b) => a.begins.localeCompare(b.begins))
                      .map((l) => (
                        <div className="crm-online" key={l.id}>
                          <button
                            type="button"
                            className="text"
                            onClick={() => show("lesson", l.id)}
                          >
                            {l.sname} · {l.subject}
                          </button>
                          <small>
                            {shortDate(
                              local(l.begins, s.zone),
                              "ccc, d MMMM · HH:mm",
                            )}
                          </small>
                          <GlassButton
                            material="tinted"
                            asChild
                            icon={<Video />}
                            iconPosition="start"
                          >
                            <a
                              href={roomLink(l.id)}
                              className="primary classroom-link"
                            >
                              Перейти в класс
                            </a>
                          </GlassButton>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            ) : page === "settings" ? (
              <div className="try-work">
                <SettingsView look={look} choose={choose} />
              </div>
            ) : (
              <div className="try-work">
                <Chats data={s} />
              </div>
            )}
            <footer className="studio-foot">
              <a href="/studio">
                Конструктор сайта <ArrowUpRight size={16} />
              </a>
              <a href="/account">Аккаунт и тариф</a>
              <button
                type="button"
                onClick={() => {
                  warn("");
                  load();
                }}
              >
                <RefreshCw size={16} />
                Обновить
              </button>
            </footer>
          </main>
        </div>
        {modal.type === "finder" ? (
          <Finder />
        ) : modal.type === "family" ? (
          <FamilyDialog data={s} student={modal.id} />
        ) : modal.type ? (
          <Modal key={modal.type + modal.id} {...modal} />
        ) : null}
        {info && (
          <div className="toast" role="status">
            {info}
          </div>
        )}
      </div>
    </App.Provider>
  );
}

function Chats({ data: s }: { data: Dashboard }) {
  const { show } = useApp();
  const order = (id: string) => s.last.find((a) => a.student === id);
  const cards = s.cards
    .slice()
    .sort((a, b) =>
      (order(b.student)?.created_at || "").localeCompare(
        order(a.student)?.created_at || "",
      ),
    );
  return (
    <section className="panel stack">
      {!cards.length && (
        <>
          <p>
            Создайте карточку ученика, чтобы открыть чат и пригласить семью.
          </p>
          <button className="primary" onClick={() => show("student")}>
            Добавить ученика
          </button>
        </>
      )}
      {cards.map((c) => (
        <button
          type="button"
          className="crm-chat-item"
          onClick={() => show("family", c.student)}
          key={c.student}
        >
          <Avatar name={c.name} />
          <span>
            <b>{c.name}</b>
            <small>
              {order(c.student)?.body || "Пригласить ученика или родителя"}
            </small>
          </span>
          <MessageCircle />
        </button>
      ))}
    </section>
  );
}
