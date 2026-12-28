import type { AppRole } from "./app-design";

export const inkColors = [
  "#172335",
  "#1b60dc",
  "#107966",
  "#d54042",
  "#8445c2",
  "#ed8b26",
];
export const drawingTools = ["pen", "line", "rect", "ellipse", "text"] as const;
export type DrawTool = (typeof drawingTools)[number];
export type Shape = {
  tool: DrawTool;
  color: string;
  width: number;
  points: number[];
  label?: string;
};
export type Mark = { shape: Shape; id: string; author: AppRole };
export type BoardEvent = {
  seq: number;
  author: AppRole;
  op: "draw" | "remove" | "clear";
  id: string;
  shape?: Shape;
};
export function applyEvents(previous: Mark[], events: BoardEvent[]) {
  const byId = new Map(previous.map((m) => [m.id, m]));
  for (const event of events) {
    if (event.op === "clear") byId.clear();
    if (event.op === "remove") byId.delete(event.id);
    if (event.op === "draw" && event.shape)
      byId.set(event.id, {
        author: event.author,
        id: event.id,
        shape: event.shape,
      });
  }
  return Array.from(byId.values());
}
export type RoomInfo = {
  workspace: string;
  role: AppRole;
  teacher: string;
  student: string;
  subject: string;
  begins: string;
  zone: string;
  minutes: number;
  parentPlan: boolean;
  opened: string | null;
};
export type Seat = { role: AppRole; device: string; media: boolean };
export type Joined = RoomInfo & { device: string; ice: RTCIceServer[] };
export type RoomUpdate = {
  seats: Seat[];
  signals: { id: number; sender: string; signal: RTCSessionDescriptionInit }[];
  events: BoardEvent[];
};
export type BoardArchivePage = Pick<
  RoomInfo,
  "role" | "workspace" | "zone" | "subject" | "begins"
> & {
  marks: Mark[];
  after: number | null;
  version: number;
};
export type Actor = {
  teacher: string;
  student?: string;
  role: AppRole;
  workspace: string;
  plan: import("./plans").Plan;
};
export const offerFirst = (self: AppRole, other: AppRole) =>
  self === "teacher" || (self === "student" && other === "parent");
export const roomLink = (lesson: string, family = false) =>
  "/cabinet/" + (family ? "learn" : "crm") + "/lesson/" + lesson;
