import { type DB, ok, str, paidSql } from "./db";
import { entitled } from "./plans";
import { requireConfirmation } from "./confirmations";
import { legalEdition } from "./legal";
import { lessonOptions } from "./site";
import { person } from "./schedule";
import { execute } from "./actions";

export async function sendInquiry(d: DB, x: Record<string, unknown>) {
  const row = await d.one(
    `select w.teacher,w.plan,w.published_revision,w.published
     from workspaces w join people p on p.id=w.teacher
     where p.slug=$1 and w.published->>'inquiry'='true' and ${paidSql} for update of w`,
    [str(x.slug, 40)],
  );
  ok(row && entitled(row.plan, "crm"), "Приём заявок закрыт", 404);
  ok(
    row.published_revision === x.revision,
    "Сайт изменился. Обновите страницу перед отправкой.",
    409,
  );
  const selected = lessonOptions(row.published).find(
    (item) => item.id === (x.option ?? "main"),
  );
  ok(selected, "Проверьте выбранное занятие", 409);
  requireConfirmation(
    x.edition,
    x.agree,
    "Подтвердите согласие на обработку данных для записи.",
  );
  const name = str(x.name, 65),
    contact = str(x.contact),
    goal = str(x.goal || "", 500, true);
  ok(contact.length >= 4, "Укажите телефон, почту или Telegram", 400);
  const key = str(x.key, 36);
  ok(
    /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(key),
    "Обновите страницу",
    400,
  );
  // A retry after a network interruption must not create another inquiry.
  await d.rows(
    `insert into site_inquiries(teacher,revision,edition,request_key,name,contact,goal,subject)
    values ($1,$2,$3,$4,$5,$6,$7,$8) on conflict(teacher,request_key) do nothing`,
    [
      row.teacher,
      row.published_revision,
      legalEdition,
      key,
      name,
      contact,
      goal,
      selected.subject,
    ],
  );
  return { ok: true };
}
export function inquiries(d: DB, teacher: string) {
  return d.rows(
    `select id,created_at,name,contact,subject,goal,status from site_inquiries
    where teacher=$1 order by case status when 'new' then 0 when 'contacted' then 1 else 2 end,
    created_at desc limit 200`,
    [teacher],
  );
}
export async function handleInquiry(
  d: DB,
  teacher: string,
  x: Record<string, unknown>,
) {
  const row = await d.one(
    "select id,status,name,contact from site_inquiries where teacher=$1 and id=$2 for update",
    [teacher, str(x.id, 36)],
  );
  ok(row, "Заявка не найдена", 404);
  ok(
    row.status === x.previous && row.status !== "converted",
    "Заявка уже изменена. Обновите список.",
    409,
  );
  const status = str(x.status, 16);
  ok(
    ["archived", "new", "contacted", "converted"].includes(status),
    "Неизвестный статус",
    400,
  );
  let student = null;
  if (status === "converted") {
    const created = await execute(d, await person(d, teacher), {
      action: "student",
      name: row.name,
      contact: row.contact,
    });
    ok(created && "id" in created, "Не удалось создать карточку", 400);
    student = created.id;
  }
  await d.rows(
    "update site_inquiries set status=$1,student=$2 where id=$3 and teacher=$4",
    [status, student, row.id, teacher],
  );
  return { ok: true };
}
