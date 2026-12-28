import { makeSite } from "./site";
import {
  lessonTemplates,
  startFrom,
  type LessonTemplate,
} from "./site-presets";

export const subjects = [
  "Математика",
  "Английский",
  "Физика",
  "Русский язык",
  "Химия",
  "Информатика",
  "География",
  "Музыка",
  "История",
  "Биология",
] as const;
export type Subject = (typeof subjects)[number];
export const validSubject = (v: unknown): v is Subject =>
  subjects.includes(v as Subject);
export const validPreset = (v: unknown): v is LessonTemplate =>
  typeof v === "string" && Object.hasOwn(lessonTemplates, v);
const matching: Partial<Record<Subject, LessonTemplate>> = {
  Математика: "school",
  Английский: "languages",
  "Русский язык": "russian",
  Информатика: "coding",
};
export function firstDraft(
  name: string,
  topic?: Subject,
  preset?: LessonTemplate,
) {
  const basic = makeSite(name, topic, "glass");
  const sample = preset || (topic && matching[topic]);
  if (sample) return startFrom(basic, sample);
  if (!topic) return undefined;
  const title = {
    Физика: "От опыта к формуле",
    Химия: "Химия на понятных примерах",
    География: "Изучаем мир по картам",
    Музыка: "От первых нот к любимым пьесам",
    История: "История в событиях и судьбах",
    Биология: "Как устроен живой мир",
  } as Partial<Record<Subject, string>>;
  basic.blocks[0].title = title[topic] || topic;
  return basic;
}
