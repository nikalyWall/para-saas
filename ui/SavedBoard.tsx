"use client";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { message, post } from "../lib/client";
import { type BoardArchivePage, type Mark } from "../lib/classroom-model";
import { local } from "../lib/shared";
import { Alert, Logo } from "./Basics";
import { Board } from "./Board";
import "./classroom.css";

export function SavedBoard({
  lesson,
  role,
}: {
  lesson: string;
  role: "crm" | "learn";
}) {
  const [board, show] = useState<BoardArchivePage>();
  const [error, warn] = useState("");
  const back = "/cabinet/" + role + "#materials";
  const as = role === "crm" ? "owner" : "family";
  useEffect(() => {
    let active = true;
    async function load() {
      const marks: Mark[] = [];
      let page: BoardArchivePage | undefined;
      do {
        const next: BoardArchivePage = await post(
          "roomArchive",
          {
            lesson,
            workspace: page?.workspace,
            version: page?.version,
            after: page?.after,
          },
          as,
        );
        if (!active) return;
        marks.push(...next.marks);
        page = next;
      } while (page.after !== null);
      show({ ...page, marks });
    }
    show(undefined);
    warn("");
    load().catch((e) => {
      if (active) warn(message(e));
    });
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) location.reload();
    };
    window.addEventListener("pageshow", restore);
    return () => {
      active = false;
      window.removeEventListener("pageshow", restore);
    };
  }, [lesson, as]);
  return (
    <main className="work class-room dark">
      <header className="class-bar">
        <Logo href={back} />
        <div className="class-subject">
          <strong>{board?.subject || "Доска занятия"}</strong>
          {board && (
            <small>
              {local(board.begins, board.zone).toFormat("d MMMM, HH:mm")}
            </small>
          )}
        </div>
        <a className="class-back" href={back}>
          <ArrowLeft /> Материалы
        </a>
      </header>
      <div className="board-archive">
        {board ? (
          <Board
            key={lesson}
            role={board.role}
            archived
            marks={board.marks}
            send={async () => false}
          />
        ) : error ? (
          <Alert error={error} />
        ) : (
          <p role="status">Открываем доску…</p>
        )}
      </div>
    </main>
  );
}
