import { useState } from "react";
import { ArrowUpRight, CircleCheck, Monitor } from "lucide-react";
import GlassButton from "@/components/liquid-glass/glass-button";
import GlassTabs from "@/components/liquid-glass/glass-tabs";
import { type LessonTemplate, lessonTemplates } from "../../lib/site-presets";
import { SiteArt } from "../SiteArt";

const examples = [
  { value: "school", label: "Школа" },
  { value: "languages", label: "Языки" },
  { value: "creative", label: "Творчество" },
] as const;
export function Showcase({ signed }: { signed: boolean }) {
  const [picked, select] = useState<LessonTemplate>("school");
  const t = lessonTemplates[picked];
  return (
    <section
      className="site-showcase dark"
      id="examples"
      aria-labelledby="sample-title"
    >
      <div className="example-text">
        <div className="example-kicker">
          <Monitor /> Конструктор сайтов
        </div>
        <h2 id="sample-title">Как будет выглядеть ваш сайт?</h2>
        <p>
          Выберите основу. После регистрации в редакторе уже будут заголовок,
          разделы и примеры занятий по вашему предмету.
        </p>
        <ul>
          <li>
            <CircleCheck />
            Измените текст, фото и цены.
          </li>
          <li>
            <CircleCheck />
            Проверьте вид на телефоне.
          </li>
          <li>
            <CircleCheck />
            Опубликуйте и поделитесь своей ссылкой.
          </li>
        </ul>
        <GlassButton
          asChild
          material="tinted"
          size="lg"
          icon={<ArrowUpRight />}
        >
          <a
            className="para-free"
            href={signed ? "/studio" : "/register?sample=" + picked}
          >
            {signed ? "Открыть конструктор" : "Начать с этого макета"}
          </a>
        </GlassButton>
      </div>
      <div className="example-all">
        <GlassTabs<LessonTemplate>
          aria-label="Примеры сайтов"
          className="glass-segments"
          size="lg"
          options={examples}
          value={picked}
          onValueChange={select}
        />
        <div className="example-window" data-preset={picked}>
          <div className="example-bar">
            <i />
            <i />
            <i />
            <span>Пример сайта · {t.label}</span>
          </div>
          <div className="example-page">
            <div className="example-content">
              <small>Индивидуальные занятия</small>
              <h3>{t.title}</h3>
              <p>{t.text}</p>
            </div>
            <div className="example-art">
              <SiteArt image={t.image} preview />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
