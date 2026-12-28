import type { FamilyRole, OpenDemo } from "./types";
import GlassTabs from "@/components/liquid-glass/glass-tabs";
import GlassButton from "@/components/liquid-glass/glass-button";
import { useRef, useEffect, useState } from "react";
import {
  NotebookPen,
  Clock3,
  CalendarCheck2,
  Presentation,
} from "lucide-react";
import { Features } from "./Teacher";
export default function Family({
  role,
  setRole,
  open,
  done,
}: {
  role: FamilyRole;
  setRole: (role: FamilyRole) => void;
  open: OpenDemo;
  done: boolean;
}) {
  const card = useRef<HTMLElement>(null),
    [expanded, set] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => set(entry.isIntersecting),
      { rootMargin: "-25% 0px -25% 0px" },
    );
    if (card.current) observer.observe(card.current);
    return () => observer.disconnect();
  }, []);
  const student = role === "student";
  return (
    <section
      ref={card}
      className={"para-family" + (expanded ? " expanded" : "")}
      id="family"
      aria-labelledby="family-title"
    >
      <h2 id="family-title">Ученик и родитель</h2>
      <p>
        {student
          ? "Ученик видит ближайший урок и домашнее задание. Если планы изменились, можно предложить другое время."
          : "Родитель может наблюдать за онлайн-уроком, посмотреть работы ребёнка и комментарии репетитора."}
      </p>
      <GlassButton
        material="tinted"
        className="para-action"
        onClick={() => open(role)}
      >
        {student ? "Открыть кабинет ученика" : "Открыть кабинет родителя"}
      </GlassButton>
      <Features
        items={[
          [CalendarCheck2, "Ближайший урок", "Дата и время"],
          [Presentation, "Формат", "Онлайн или очно"],
          [NotebookPen, "Задания", "Что сделать дома"],
          [
            Clock3,
            "Посещаемость",
            done ? "Максим был на уроке" : "История занятий",
          ],
        ]}
      />
      <GlassTabs<FamilyRole>
        className="para-switch glass-segments"
        aria-label="Чей кабинет показать"
        options={[
          { value: "student", label: "Ученик" },
          { value: "family", label: "Родитель" },
        ]}
        value={role}
        onValueChange={setRole}
      />
      <button
        className="para-devices"
        onClick={() => open(role)}
        aria-label={
          student
            ? "Попробовать кабинет ученика"
            : "Попробовать кабинет родителя"
        }
      >
        <img
          key={role + done}
          width={2064}
          height={1218}
          loading="lazy"
          src={"/studio/demo/" + role + (done ? "-done" : "") + ".webp"}
          alt={student ? "Мои занятия" : "Посещаемость Максима"}
        />
        <img
          key={"mobile" + role + done}
          width={780}
          height={1688}
          loading="lazy"
          src={"/studio/demo/" + role + (done ? "-done" : "") + "-mobile.webp"}
          alt="Кабинет на телефоне"
        />
      </button>
    </section>
  );
}
