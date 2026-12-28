import type { ReactNode } from "react";
import { type AppView } from "../lib/app-design";
import { shortDate, local } from "../lib/shared";
import { AppHome, type AppSummary } from "./AppHome";
import { AppMeta, RegisterApp } from "./Install";
import { Logo } from "./Basics";
import type { Dashboard } from "./CRM";
import type { Diary } from "./Portal";

export type AppParams = Promise<{ app?: string; fromApp?: string }>;

export async function AppEntry({
  view,
  params,
  summary,
  role,
  children,
}: {
  view?: AppView | null;
  params: AppParams;
  summary: AppSummary;
  role: "crm" | "learn";
  children: ReactNode;
}) {
  const { app, fromApp } = await params;
  if (
    (app || fromApp) &&
    (!view ||
      (app !== "home" && (app || fromApp) !== view.id + "-" + view.role))
  ) {
    return (
      <main className="work">
        <RegisterApp role={role} enabled={!!view} />
        <div className="w-auth">
          <Logo />
          <section>
            <h1>Приложение недоступно</h1>
            <p>
              Проверьте, что вы вошли в нужный кабинет и приложение
              опубликовано.
            </p>
            <a className="w-button" href={"/cabinet/" + role}>
              Перейти в текущий кабинет
            </a>
          </section>
        </div>
      </main>
    );
  }
  return (
    <>
      {view && <AppMeta role={role} view={view} />}
      {view && app ? <AppHome view={view} summary={summary} /> : children}
    </>
  );
}

export function overview(data: Dashboard | Diary): AppSummary {
  const { lessons, zone, now } = data;
  const future = lessons
    .filter(
      (l) => l.status === "planned" && Date.parse(l.ends) > Date.parse(now),
    )
    .sort((a, b) => Date.parse(a.begins) - Date.parse(b.begins));
  const next = future[0];
  const date = next
    ? shortDate(local(next.begins, zone), "ccc, d MMM · HH:mm")
    : "Нет ближайших занятий";
  if ("me" in data) {
    const today = future.filter((l) =>
      local(l.begins, zone).hasSame(local(now, zone), "day"),
    );
    const pending =
      lessons.filter((l) => l.status === "request").length +
      data.inquiries.filter((r) => r.status === "new").length;
    return {
      teacher: data.me.name,
      subject: data.me.info.subject,
      next: date,
      facts: {
        today: "Впереди · " + today.length,
        week: "План · " + future.length,
        students: "В списке · " + data.cards.length,
        requests: pending ? "Новых · " + pending : "Новых пока нет",
        ledger: "Личный учёт",
        settings: "Профиль и время",
        classroom:
          "Занятий · " + future.filter((l) => l.meeting === "online").length,
        homework:
          "На проверке · " +
          data.study.tasks.filter((t) => t.status === "submitted").length,
        materials:
          "В библиотеке · " +
          (data.study.materials.length + data.study.boards.length),
      },
    };
  }
  return {
    teacher: data.teacher,
    subject: data.subject,
    student: data.student,
    next: date,
    facts: {
      schedule: "Впереди · " + future.length,
      history:
        "Проведено · " + lessons.filter((l) => l.status === "done").length,
      homework: data.study.tasks.length
        ? "В работе · " +
          data.study.tasks.filter((t) => t.status !== "accepted").length
        : data.homework
          ? "Посмотреть задание"
          : "Заданий пока нет",
      classroom: data.role === "parent" ? "Наблюдение" : "Видео и доска",
      chat: "Сообщения",
      materials:
        "В библиотеке · " +
        (data.study.materials.length + data.study.boards.length),
    },
  };
}
