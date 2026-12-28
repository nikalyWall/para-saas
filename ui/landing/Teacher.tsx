import GlassButton from "@/components/liquid-glass/glass-button";
import { EmotionCat } from "../../app/EmotionCat";
import type { OpenDemo } from "./types";
import {
  CalendarDays,
  Users,
  Wallet,
  Play,
  ClipboardList,
  ArrowUpRight,
} from "lucide-react";
export function Features({
  items,
}: {
  items: [typeof Play, string, string][];
}) {
  return (
    <div className="para-features">
      {items.map(([Icon, title, body]) => (
        <div key={title}>
          <Icon />
          <strong>{title}</strong>
          <span>{body}</span>
        </div>
      ))}
    </div>
  );
}
export default function Teacher({
  open,
  done,
  film,
}: {
  open: OpenDemo;
  done: boolean;
  film: () => void;
}) {
  return (
    <section
      className="para-teacher"
      id="teacher"
      aria-labelledby="teacher-title"
    >
      <h2 id="teacher-title">Кабинет репетитора</h2>
      <p>
        Ведите уроки, проверяйте задания и отмечайте полученные оплаты в личном
        табеле.
      </p>
      <div className="teacher-actions">
        <GlassButton
          material="tinted"
          className="para-action blue"
          onClick={() => open("today")}
        >
          Попробовать
        </GlassButton>
        <GlassButton
          material="tinted"
          className="para-film-start"
          size="md"
          icon={<Play />}
          iconPosition="start"
          onClick={film}
        >
          Смотреть видео · 1:55
        </GlassButton>
      </div>
      <Features
        items={[
          [CalendarDays, "Расписание", "Уроки и свободные окна"],
          [ClipboardList, "Заявки", "Запись и переносы"],
          [Users, "Ученики", "Задания и заметки"],
          [Wallet, "Табель", "Часы и оплаты"],
        ]}
      />
      <div className="para-desk">
        <img
          className="photo"
          src="/landing/desk.webp"
          alt="Ноутбук на стопке учебников"
          width="1536"
          height="1024"
          fetchPriority="high"
        />
        <button
          className="para-screen"
          aria-label="Открыть расписание репетитора"
          onClick={() => open("today")}
        >
          <img
            width="1376"
            height="812"
            src={
              done ? "/studio/demo/today-done.webp" : "/studio/demo/today.webp"
            }
            alt="План на сегодня в «Паре»"
            fetchPriority="high"
          />
        </button>
      </div>
      <div className="para-float">
        <a className="para-release" href="#lesson">
          <div className="para-school">
            <img src="/bell.webp" alt="" width="56" height="56" />
            <EmotionCat mood={done ? "happy" : "curious"} />
            <img src="/pencils.webp" alt="" width="56" height="56" />
          </div>
          <span>
            Пробный урок <ArrowUpRight />
          </span>
        </a>
      </div>
    </section>
  );
}
