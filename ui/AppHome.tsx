"use client";
import GlassButton from "@/components/liquid-glass/glass-button";
import { useState, type CSSProperties } from "react";
import {
  ArrowDownToLine,
  BookOpen,
  CalendarDays,
  CalendarRange,
  ChevronRight,
  Clock3,
  FolderOpen,
  GraduationCap,
  Inbox,
  MessagesSquare,
  Settings,
  UsersRound,
  Wallet,
  LayoutDashboard,
  CalendarCheck2,
  Video,
} from "lucide-react";
import {
  appColor,
  appPath,
  roleNames,
  symbols,
  type AppView,
  type Module,
  type SymbolName,
} from "../lib/app-design";
import { Sheet } from "./Basics";
import { RegisterApp, InstallButton } from "./Install";
import "./app-home.css";

export const icons = {
  today: Clock3,
  week: CalendarRange,
  students: UsersRound,
  requests: Inbox,
  ledger: Wallet,
  settings: Settings,
  schedule: CalendarDays,
  homework: BookOpen,
  history: GraduationCap,
  classroom: Video,
  chat: MessagesSquare,
  materials: FolderOpen,
};
export function AppIcon({
  symbol,
  color,
}: {
  symbol: SymbolName;
  color: string;
}) {
  return (
    <span aria-hidden className="pa-symbol" style={{ background: color }}>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="white"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {symbols[symbol].paths.map((path) => (
          <path key={path} d={path} />
        ))}
      </svg>
    </span>
  );
}
export type AppSummary = {
  teacher: string;
  subject: string;
  student?: string;
  next: string;
  facts: Partial<Record<Module, string>>;
};
export function AppFace({
  view,
  summary,
  sample = false,
}: {
  view: AppView;
  summary: AppSummary;
  sample?: boolean;
}) {
  const [detail, show] = useState<Module | "install" | "all" | null>(null);
  const role = view.role,
    config = view.screen;
  const path = appPath(role);
  const when = role === "teacher" ? "today" : "schedule";
  const hasLesson = config.sections.some(
    (s) => s.id === when || (s.id === "week" && role === "teacher"),
  );
  const text =
    detail && detail !== "all" && detail !== "install"
      ? config.sections.find((s) => s.id === detail)?.label
      : "";
  const vars = {
    "--pa-accent": view.color,
    "--pa-bg": appColor(view.theme),
    "--pa-r":
      view.shape === "square" ? "4px" : view.shape === "soft" ? "14px" : "24px",
  } as CSSProperties;
  return (
    <div
      className="pa-screen"
      style={vars}
      data-theme={view.theme}
      data-layout={view.layout}
    >
      <div className="pa-body">
        <header className="pa-title">
          <AppIcon symbol={view.symbol} color={view.color} />
          <div>
            <strong>{view.name || "Мои занятия"}</strong>
            <small>
              {roleNames[role]} · {summary.student || summary.teacher}
            </small>
          </div>
          <GlassButton
            type="button"
            material="tinted"
            aria-label="Установка приложения"
            onClick={() => show("install")}
          >
            <ArrowDownToLine />
          </GlassButton>
        </header>
        <section className="pa-hero">
          <div className="pa-overline">{summary.subject || "Уроки"}</div>
          <h1>{config.heading || "Мой кабинет"}</h1>
          {config.message && <p>{config.message}</p>}
          {hasLesson && (
            <div className="pa-next">
              <CalendarCheck2 /> <span>{summary.next}</span>
            </div>
          )}
        </section>
        <div className="pa-row">
          <h2>Разделы</h2>
          {sample && <small>Пример данных</small>}
        </div>
        <nav className="pa-grid" aria-label="Разделы приложения">
          {config.sections.map((section) => {
            const Icon = icons[section.id];
            const content = (
              <>
                <span className="pa-glyph">
                  <Icon />
                </span>
                <span className="pa-info">
                  <b>{section.label || "Раздел"}</b>
                  <small>{summary.facts[section.id]}</small>
                </span>
                <ChevronRight />
              </>
            );
            return sample ? (
              <button
                type="button"
                key={section.id}
                onClick={() => show(section.id)}
              >
                {content}
              </button>
            ) : (
              <a
                key={section.id}
                href={
                  path + "?fromApp=" + view.id + "-" + role + "#" + section.id
                }
              >
                {content}
              </a>
            );
          })}
        </nav>
        {!config.sections.length && (
          <p>Выберите хотя бы один раздел в настройках этой роли.</p>
        )}
        <div className="pa-bottom">
          {sample ? (
            <button type="button" onClick={() => show("all")}>
              <LayoutDashboard /> Открыть кабинет
            </button>
          ) : (
            <a href={path + "?fromApp=" + view.id + "-" + role}>
              <LayoutDashboard /> Открыть кабинет
            </a>
          )}
          {role !== "teacher" && <small>{summary.teacher}</small>}
        </div>
      </div>
      {detail && (
        <Sheet
          title={
            detail === "install"
              ? "Установка приложения"
              : detail === "all"
                ? "Полный кабинет"
                : text || "Раздел"
          }
          close={() => show(null)}
        >
          {detail === "install" ? (
            <>
              <div className="pa-launch">
                <AppIcon symbol={view.symbol} color={view.color} />
                <b>{view.shortName}</b>
              </div>
              {sample ? (
                <p>
                  Так будет выглядеть иконка на экране телефона. Установить
                  приложение можно из своего кабинета после публикации.
                </p>
              ) : (
                <InstallButton />
              )}
            </>
          ) : (
            <>
              <p>
                {detail === "all"
                  ? "Здесь откроется полный кабинет."
                  : summary.facts[detail]}
              </p>
              <p className="w-hint">
                Это пример для роли «{roleNames[role]}». После публикации плитка
                откроет соответствующий раздел с данными пользователя.
              </p>
            </>
          )}
          <button type="button" className="w-button" onClick={() => show(null)}>
            Назад к приложению
          </button>
        </Sheet>
      )}
    </div>
  );
}

export function AppHome({
  view,
  summary,
}: {
  view: AppView;
  summary: AppSummary;
}) {
  return (
    <main className="work pa-live">
      <RegisterApp role={view.role === "teacher" ? "crm" : "learn"} enabled />
      <AppFace view={view} summary={summary} />
    </main>
  );
}
