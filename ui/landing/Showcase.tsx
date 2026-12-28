import { useState } from "react";
import { ArrowUpRight, CircleCheck, Monitor, Gamepad2 } from "lucide-react";
import GlassButton from "@/components/liquid-glass/glass-button";
import GlassTabs from "@/components/liquid-glass/glass-tabs";
import { type LessonTemplate, lessonTemplates } from "../../lib/site-presets";
import { CoverPreview } from "../TemplateGallery";
import { templateIds } from "../../lib/site-presets";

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
          Откройте пример и попробуйте задание глазами ученика. После
          регистрации вы сможете настроить сайт под свой предмет.
        </p>
        <ul>
          <li>
            <CircleCheck />
            Измените текст, фото и цены.
          </li>
          <li>
            <CircleCheck />
            Добавьте пробную игру перед записью.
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
            href={(signed ? "/studio" : "/register") + "?sample=" + picked}
          >
            {signed ? "Открыть конструктор" : "Начать с этого макета"}
          </a>
        </GlassButton>
        <a href="/examples" className="example-browse">
          Все шаблоны <span>{templateIds.length}</span>
          <ArrowUpRight />
        </a>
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
          <div className="example-live">
            <CoverPreview preset={picked} />
            <a href={"/examples/" + picked} className="example-try">
              <Gamepad2 /> Открыть сайт и сыграть <ArrowUpRight />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
