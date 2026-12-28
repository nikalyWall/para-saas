export const taskNames = {
  assigned: "Задано",
  submitted: "На проверке",
  revision: "На доработке",
  accepted: "Принято",
};
export type Result = keyof typeof taskNames;
export type Contents = { body: string; link: string; photos: string[] };
export type Material = Contents & {
  id: string;
  title: string;
  created_at: string;
  shared?: string[];
  version: number;
};
export type Turn = Contents & {
  version: number;
  outcome: Exclude<Result, "assigned">;
  created_at: string;
};
export type Homework = Contents & {
  id: string;
  title: string;
  status: Result;
  version: number;
  created_at: string;
  due_at: string;
  student?: string;
  lesson?: string | null;
  material?: string | null;
  turns: Turn[];
};
export type SavedBoard = {
  id: string;
  subject: string;
  begins: string;
  student?: string;
};
export type Study = {
  tasks: Homework[];
  materials: Material[];
  boards: SavedBoard[];
};
export function awaiting(task: Homework) {
  return task.status === "assigned" || task.status === "revision";
}
export const studyPhotoUrl = (id: string, family: boolean) =>
  "/study-photo/" + id + (family ? "?as=family" : "");
