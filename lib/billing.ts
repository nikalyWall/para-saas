import { type Plan, plans, entitled, isPlan, offer } from "./plans";
import { type DB, ok, pilotMode, paidSql, str } from "./db";
import { contactLinks, type Site } from "./site";

/** Real payment processing is deliberately disconnected in this demo. */
export type Rail = "domestic_card" | "international_card" | "crypto";
export type Order = {
  teacher: string;
  plan: Plan;
  amountMinor: number;
  currency: "RUB";
  key: string;
  rail: Rail;
};
export interface BillingProvider {
  create(order: Order): Promise<{ reference: string; url: string }>;
  verifyEvent(
    raw: Uint8Array,
    headers: Headers,
  ): Promise<{
    key: string;
    status: "paid" | "cancelled" | "refunded";
    amountMinor: number;
    currency: string;
  }>;
}
export const provider: BillingProvider | null = null;
export const priceMinor = (plan: Plan) => plans[plan].monthly * 100;

export async function switchPlan(
  d: DB,
  teacher: string,
  next: Plan,
  by: "operator" | "user" | "test" | "publish",
) {
  ok(isPlan(next), "Выберите тариф", 400);
  const row = await d.one(
    "select plan,published,requested_plan from workspaces where teacher=$1 for update",
    [teacher],
  );
  ok(row);
  const before: Plan = row.plan;
  const site: Site | null = row.published;
  ok(
    by !== "user" || !pilotMode || next === before,
    "Смените тариф через тестовую оплату",
    402,
  );
  if (by !== "publish" && next === "site" && site && !contactLinks(site).length)
    ok(
      false,
      "Перед переходом на «Сайт» опубликуйте телефон, почту или ссылку на мессенджер или снимите сайт с публикации.",
      409,
    );
  const manual = by === "user" && !pilotMode;
  const pending = manual && before !== next;
  const via =
    before === next
      ? "cancel"
      : manual
        ? "request"
        : by !== "operator"
          ? "pilot"
          : "operator";
  if (before !== next || row.requested_plan) {
    await d.rows(
      "insert into plan_history(teacher,previous,target,via) values($1,$2,$3,$4)",
      [teacher, before, next, via],
    );
    await d.rows(
      "update workspaces set plan=$2,requested_plan=$3 where teacher=$1",
      [teacher, pending ? before : next, pending ? next : null],
    );
  }
  if (pending || before === next)
    return { plan: before, requested: pending ? next : null };
  if (!entitled(next, "portal")) {
    const keepStudent = entitled(next, "lessons");
    await d.rows(
      "delete from access_keys where teacher=$1 and (not $2 or role='parent')",
      [teacher, keepStudent],
    );
    await d.rows(
      "delete from room_seats s using lessons l where s.lesson=l.id and l.teacher=$1 and (not $2 or s.role='parent')",
      [teacher, keepStudent],
    );
    if (!keepStudent)
      await d.rows(
        "update lesson_rooms r set opened=null from lessons l where r.lesson=l.id and l.teacher=$1",
        [teacher],
      );
    await d.rows("delete from window_alerts where teacher=$1", [teacher]);
    const members =
      "(select $1::uuid union select student from roster where teacher=$1)";
    await d.rows("update people set chat=null where id in " + members, [
      teacher,
    ]);
    await d.rows(
      "delete from tokens where purpose='bind' and person in " + members,
      [teacher],
    );
    await d.rows(
      "update notices set delivery='stale' where delivery='pending' and recipient in " +
        members,
      [teacher],
    );
  }
  await d.rows(
    "update people set info=jsonb_set(info,'{publish}',$2::jsonb) where id=$1",
    [teacher, JSON.stringify(!!site?.booking && entitled(next, "booking"))],
  );
  return { plan: next, requested: null };
}

// The caller holds the workspace lock. The initial payment and the exact
// publication the owner approved succeed or roll back together.
export async function testCheckout(
  d: DB,
  teacher: string,
  x: Record<string, unknown>,
) {
  ok(pilotMode, "Тестовая оплата в этом окружении отключена", 403);
  ok(
    x.workspace === teacher && x.confirmTest === true,
    "Подтвердите тестовую оплату",
    400,
  );
  const next = x.plan;
  ok(isPlan(next), "Выберите тариф", 400);
  const key = str(x.key, 36);
  ok(
    /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(key),
    "Проверьте номер тестовой оплаты",
    400,
  );
  const period = x.period;
  ok(period === "month" || period === "year", "Выберите срок публикации", 400);
  const existing = await d.one(
    "select plan,period,revision,operation from demo_orders where teacher=$1 and order_key=$2",
    [teacher, key],
  );
  if (existing) {
    ok(
      existing.plan === next &&
        existing.period === period &&
        existing.revision === x.revision &&
        existing.operation === x.action,
      "Этот платёж уже обработан",
      409,
    );
    return false;
  }
  const w = await d.one(
    "select plan,revision," +
      paidSql +
      " active from workspaces w where teacher=$1 for update",
    [teacher],
  );
  ok(
    w && x.revision === w.revision && x.previous === w.plan,
    "Изменились условия или черновик. Обновите страницу.",
    409,
  );
  ok(
    !w.active || w.plan !== next,
    "Тариф уже оплачен. Обновите страницу.",
    409,
  );
  ok(
    x.action === "checkout" || w.active,
    "Сначала опубликуйте сайт из конструктора",
    402,
  );
  ok(
    x.result === "success",
    "Тестовый платёж отклонён. Черновик сохранён, повторите попытку.",
    402,
  );
  await switchPlan(
    d,
    teacher,
    next,
    x.action === "checkout" ? "publish" : "test",
  );
  const row = await d.one(
    `insert into demo_orders (teacher,order_key,plan,amount_minor,revision,operation,period,paid_until)
    values ($1,$2,$3,$4,$5,$6,$7,now()+case when $7='year' then interval '1 year' else interval '1 month' end) returning paid_until`,
    [
      teacher,
      key,
      next,
      offer(next, period).total * 100,
      w.revision,
      x.action,
      period,
    ],
  );
  await d.rows(
    "update workspaces set paid_until=$2,paid_plan=$3 where teacher=$1",
    [teacher, row.paid_until, next],
  );
  return true;
}
