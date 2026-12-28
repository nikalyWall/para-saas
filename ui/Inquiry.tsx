"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, ChevronDown, MessageCircle } from "lucide-react";
import { DocLink } from "./Documents";
import { type LessonOption } from "../lib/site";
import { legalEdition } from "../lib/legal";
import { post, message } from "../lib/client";
import "./booking.css";

export function Inquiry({
  slug,
  revision,
  lessons,
  label,
  request,
}: {
  slug: string;
  revision?: number;
  lessons: LessonOption[];
  label?: string;
  request?: { id: string };
}) {
  const [open, toggle] = useState(false),
    [busy, wait] = useState(false),
    [done, finish] = useState(false);
  const [error, warn] = useState(""),
    [option, choose] = useState("main");
  const key = useRef("");
  useEffect(() => {
    if (request) {
      toggle(true);
      choose(request.id);
    }
  }, [request]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !revision) return;
    const values = Object.fromEntries(new FormData(event.currentTarget));
    wait(true);
    warn("");
    key.current ||= crypto.randomUUID();
    try {
      await post("inquiry", {
        ...values,
        slug,
        revision,
        option,
        key: key.current,
        agree: values.agree === "on",
        edition: legalEdition,
      });
      finish(true);
    } catch (e) {
      warn(message(e));
    } finally {
      wait(false);
    }
  }
  if (done)
    return (
      <div className="booking" role="status">
        <h3>
          <Check /> Заявка передана репетитору
        </h3>
        <p>
          Преподаватель сможет ответить по указанному контакту. Время урока пока
          не выбрано.
        </p>
      </div>
    );
  return (
    <div className="booking t-inquiry" data-open={open}>
      <button
        type="button"
        className="t-primary"
        aria-expanded={open}
        disabled={busy}
        onClick={() => toggle(!open)}
      >
        <MessageCircle />
        {open ? "Свернуть форму" : label || "Обсудить занятия"}
        <ChevronDown />
      </button>
      <form hidden={!open} onSubmit={submit}>
        <p>Оставьте контакт для ответа. Выбрать время можно позже.</p>
        {lessons.length > 1 && (
          <label className="b-choice">
            Какое занятие интересует
            <select value={option} onChange={(e) => choose(e.target.value)}>
              {lessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.subject}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Как к вам обращаться
          <input name="name" required maxLength={65} autoComplete="name" />
        </label>
        <label>
          Телефон, почта или Telegram
          <input name="contact" minLength={4} maxLength={120} required />
        </label>
        <label>
          Цель занятий
          <textarea
            name="goal"
            rows={3}
            maxLength={500}
            placeholder="Необязательно"
          />
        </label>
        <p>
          Для демо используйте вымышленные контакты взрослого.{" "}
          <DocLink id="privacy">Политика обработки данных</DocLink>
        </p>
        <label className="b-agree">
          <input type="checkbox" name="agree" required />
          <span>
            Даю <DocLink id="booking">согласие на обработку данных</DocLink> для
            связи с репетитором.
          </span>
        </label>
        {!revision && (
          <p>Предпросмотр. Отправка станет доступна на опубликованном сайте.</p>
        )}
        {error && <p role="alert">{error}</p>}
        <button
          type="submit"
          className="t-primary"
          disabled={busy || !revision}
        >
          {busy ? "Отправляем…" : "Оставить заявку"}
        </button>
      </form>
    </div>
  );
}
