"use client";
import { useState } from "react";
import { useApp } from "../app/common";
import { local } from "../lib/shared";
import { copy } from "../lib/client";

const labels = {
  new: "Новая",
  contacted: "Связались",
  converted: "Карточка создана",
  archived: "В архиве",
};
export type InquiryRow = {
  id: string;
  created_at: string;
  name: string;
  contact: string;
  subject: string;
  goal: string;
  status: keyof typeof labels;
};

export function InquiryInbox({ rows }: { rows: InquiryRow[] }) {
  const { s, run, toast, busy } = useApp();
  const [confirm, ask] = useState("");
  const [archive, show] = useState(false);
  if (!rows.length) return null;
  const closed = (r: InquiryRow) =>
    r.status === "converted" || r.status === "archived";
  const list = rows.filter((r) => closed(r) === archive);
  return (
    <section className="stack crm-inquiries">
      <div className="crm-inquiry-head">
        <h2>Без выбора времени</h2>
        <button type="button" onClick={() => show(!archive)}>
          {archive ? "К открытым" : "Завершённые"} · {rows.length - list.length}
        </button>
      </div>
      {!list.length && (
        <p>
          {archive
            ? "Завершённых заявок пока нет"
            : "Нет открытых заявок без времени"}
        </p>
      )}
      {list.map((r) => {
        async function change(status: InquiryRow["status"]) {
          await run(
            "inquiryStatus",
            { id: r.id, previous: r.status, status },
            status === "converted"
              ? "Карточка добавлена в раздел «Ученики»"
              : "Статус заявки обновлён",
          );
          ask("");
        }
        return (
          <article className="panel stack" key={r.id}>
            <small>
              {labels[r.status]} ·{" "}
              {local(r.created_at, s.zone).toFormat("d MMMM, HH:mm")}
            </small>
            <h3>
              {r.name} · {r.subject}
            </h3>
            <div className="crm-inquiry-actions">
              <span>{r.contact}</span>
              <button
                type="button"
                className="link"
                onClick={async () =>
                  toast(
                    (await copy(r.contact))
                      ? "Контакт скопирован"
                      : "Выделите и скопируйте контакт",
                  )
                }
              >
                Скопировать контакт
              </button>
            </div>
            {r.goal && <p>{r.goal}</p>}
            {confirm === r.id ? (
              <div className="crm-inquiry-actions">
                <span>Создать карточку с этим именем и контактом?</span>
                <button
                  type="button"
                  className="primary"
                  disabled={busy}
                  onClick={() => change("converted")}
                >
                  Да, создать
                </button>
                <button type="button" onClick={() => ask("")}>
                  Отмена
                </button>
              </div>
            ) : (
              <div className="crm-inquiry-actions">
                {r.status === "new" && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => change("contacted")}
                  >
                    Связались
                  </button>
                )}
                {!archive && (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => ask(r.id)}
                    >
                      Создать карточку ученика
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => change("archived")}
                    >
                      В архив
                    </button>
                  </>
                )}
                {r.status === "archived" && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => change("new")}
                  >
                    Вернуть в работу
                  </button>
                )}
              </div>
            )}
          </article>
        );
      })}
    </section>
  );
}
