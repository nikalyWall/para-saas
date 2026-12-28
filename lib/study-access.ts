import { owner } from "./account";
import type { Actor } from "./classroom-model";
import { type DB, lockWorkspace, ok } from "./db";
import { family } from "./families";
import { entitled } from "./plans";

export type SessionKeys = { ownerKey: string; familyKey: string };
export async function studyAccess(
  d: DB,
  { ownerKey, familyKey }: SessionKeys,
  as: unknown,
  workspace?: unknown,
): Promise<Actor> {
  let actor: Actor;
  if (as === "family") {
    const child = await family(d, familyKey);
    ok(
      child,
      "Приглашение больше не действует. Попросите новое у репетитора.",
      401,
    );
    actor = child;
  } else {
    const teacher = await owner(d, ownerKey);
    ok(teacher, "Войдите в кабинет репетитора", 401);
    actor = {
      teacher,
      role: "teacher",
      workspace: teacher,
      plan: await lockWorkspace(d, teacher),
    };
  }
  if (workspace !== undefined)
    ok(
      actor.workspace === workspace,
      "Открыт другой кабинет. Обновите страницу.",
      409,
    );
  ok(
    entitled(actor.plan, "lessons"),
    "Для занятий нужен тариф с онлайн-уроками",
  );
  return actor;
}
