"use client";
import { useState, memo } from "react";
import { ArrowUpRight, Gamepad2 } from "lucide-react";
import {
  lessonTemplates,
  previewCover,
  templateIds,
  trialLabels,
  type LessonTemplate,
} from "../lib/site-presets";
import { TeacherSite } from "./TeacherSite";
import "./template-gallery.css";

const groups = [
  "Все",
  "Школа",
  "Экзамены",
  "Языки",
  "Науки",
  "Искусство",
] as const;
type Filter = (typeof groups)[number];

export const CoverPreview = memo(function CoverPreview({
  preset,
}: {
  preset: LessonTemplate;
}) {
  return (
    <div className="tt-cover" aria-hidden="true" inert>
      <div className="tt-scale">
        <TeacherSite thumbnail site={previewCover(preset)} mode="preview" />
      </div>
    </div>
  );
});

export function TemplateGallery({
  choose,
}: {
  choose?: (key: LessonTemplate) => void;
}) {
  const [filter, set] = useState<Filter>("Все");
  const visible = templateIds.filter(
    (key) => filter === "Все" || lessonTemplates[key].group === filter,
  );
  return (
    <div className="tt-browser">
      <div className="tt-filters" role="group" aria-label="Направление">
        {groups.map((group) => (
          <button
            type="button"
            aria-pressed={filter === group}
            key={group}
            onClick={() => set(group)}
          >
            {group}
            {group === "Все" && <span>{templateIds.length}</span>}
          </button>
        ))}
      </div>
      <div className="ed-template-options tt-cards" aria-live="polite">
        {visible.map((key) => {
          const t = lessonTemplates[key];
          const name =
            key === "school"
              ? "Математика"
              : key === "languages"
                ? "Английский"
                : key === "creative"
                  ? "Керамика"
                  : key === "russian"
                    ? "Русский язык · ОГЭ"
                    : t.label;
          const content = (
            <>
              <span className="tt-card-title">{name}</span>
              <span className="tt-card-game">
                <Gamepad2 />
                {trialLabels[t.task]}
              </span>
              <span className="tt-open">
                <ArrowUpRight />
              </span>
            </>
          );
          return (
            <div className="tt-card" data-template={key} key={key}>
              <CoverPreview preset={key} />
              {choose ? (
                <button
                  className="tt-info"
                  type="button"
                  onClick={() => choose(key)}
                >
                  {content}
                </button>
              ) : (
                <a className="tt-info" href={"/examples/" + key}>
                  {content}
                </a>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
