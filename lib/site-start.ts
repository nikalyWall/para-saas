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
const matching: Record<Subject, LessonTemplate> = {
  Математика: "school",
  Английский: "languages",
  Физика: "physics",
  "Русский язык": "russian",
  Химия: "chemistry",
  Информатика: "coding",
  География: "geography",
  Музыка: "music",
  История: "history",
  Биология: "biology",
};
export function firstDraft(
  name: string,
  topic?: Subject,
  preset?: LessonTemplate,
) {
  return startFrom(
    makeSite(name, topic, "atlas"),
    preset || (topic ? matching[topic] : "school"),
  );
}
