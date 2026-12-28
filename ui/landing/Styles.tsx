import GlassButton from "@/components/liquid-glass/glass-button";
import type { OpenDemo } from "./types";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
const looks = [
  ["glass", "Стекло"],
  ["mint", "Мята"],
  ["dusk", "Вечер"],
  ["tempo", "Ритм"],
] as const;
export default function Styles({ open }: { open: OpenDemo }) {
  const [style, choose] = useState(0);
  return (
    <section id="styles" className="para-themes" aria-labelledby="styles-title">
      <div>
        <h2 id="styles-title">
          Один кабинет
          <br />
          <span>Четыре стиля</span>
        </h2>
        <div className="para-swatches" role="group" aria-label="Оформление">
          {looks.map(([id, name], i) => (
            <button
              key={id}
              aria-pressed={i === style}
              onClick={() => choose(i)}
            >
              <i data-tone={id} />
              {name}
            </button>
          ))}
        </div>
        <GlassButton
          className="para-action"
          material="tinted"
          icon={<ArrowUpRight />}
          onClick={() => open("today", looks[style][0])}
        >
          {"Открыть «" + looks[style][1] + "»"}
        </GlassButton>
      </div>
      <button
        className="para-sample"
        onClick={() => open("today", looks[style][0])}
        aria-label="Открыть выбранный стиль"
      >
        <img
          key={style}
          loading="lazy"
          src={
            looks[style][0] === "glass"
              ? "/studio/demo/today.webp"
              : "/landing/" + looks[style][0] + "-today.webp"
          }
          alt={"Кабинет в стиле «" + looks[style][1] + "»"}
          width="1376"
          height="812"
        />
      </button>
    </section>
  );
}
