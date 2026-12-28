import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { owner, random } from "./api-helper.mjs";
import { tx, pool } from "../lib/db.ts";
import { defaultApp } from "../lib/app-design.ts";
import { legalEdition } from "../lib/legal.ts";
import { offer, planIds, plans } from "../lib/plans.ts";

const tutor = await owner(),
  student = await owner(),
  parent = await owner(),
  visitor = await owner();
const slug = "payment-" + random();
function payment(w, plan = w.plan, period = "month") {
  return {
    workspace: w.teacher,
    plan,
    period,
    previous: w.plan,
    revision: w.revision,
    key: randomUUID(),
    amountMinor: 1,
    confirmTest: true,
    result: "success",
    distribute: true,
    edition: legalEdition,
  };
}
const space = () => tutor.api("space");
const expire = (teacher) =>
  tx((d) =>
    d.rows(
      "update workspaces set paid_until=now()-interval '1 minute' where teacher=$1",
      [teacher],
    ),
  );
const readEvents = (teacher) =>
  tx((d) =>
    d.one(
      `select
  (select count(*)::int from demo_orders where teacher=$1) orders,
  (select count(*)::int from demo_confirmations where teacher=$1 and document='publication') consents,
  (select count(*)::int from releases where teacher=$1) releases`,
      [teacher],
    ),
  );
try {
  assert.deepEqual(
    planIds.map((p) => offer(p, "year").total),
    [9900, 29900, 49900],
  );
  for (const id of planIds)
    assert.equal(offer(id, "year").saving, 2 * plans[id].monthly);
  let w = await tutor.register("full");
  assert.equal(w.active, false);
  const teacher = w.teacher;
  const app = { ...defaultApp(), enabled: true };
  w = await tutor.store(w, {
    ...w.draft,
    slug,
    booking: true,
    publicEmail: "tutor@example.invalid",
    app,
  });
  const buy = payment(w, "full", "year");
  await visitor.access("/t/" + slug, 404);
  await tutor.access("/cabinet/crm/manifest.webmanifest", 404);
  await tutor.api("dashboard", {}, 403);
  await tutor.api("plan", { plan: "crm" }, 402);
  await tutor.api("publish", buy, 402);
  await tutor.api("changeTestPlan", buy, 402);
  for (const [delta, status] of [
    [{ confirmTest: false }, 400],
    [{ result: "declined" }, 402],
    [{ period: "week" }, 400],
    [{ previous: "crm" }, 409],
    [{ revision: w.revision - 1 }, 409],
    [{ plan: "crm" }, 400],
    [{ distribute: false }, 400],
    [{ edition: "old" }, 409],
  ])
    await tutor.api("checkout", { ...buy, ...delta }, status);
  assert.deepEqual(await readEvents(teacher), {
    orders: 0,
    consents: 0,
    releases: 0,
  });
  assert.equal((await space()).draft.app.enabled, true);
  await visitor.access("/t/" + slug, 404);
  console.log(
    "Бесплатный макет сохранён. Отказ, неподходящий тариф, устаревшие согласия и версия не публикуют сайт.",
  );
  const [paid, retry] = await Promise.all([
    tutor.api("checkout", buy),
    tutor.api("checkout", buy),
  ]);
  assert.deepEqual(await readEvents(teacher), {
    orders: 1,
    consents: 1,
    releases: 1,
  });
  assert.equal(paid.active, true);
  assert.equal(retry.paidUntil, paid.paidUntil);
  assert.equal(paid.orders[0].period, "year");
  assert.equal(paid.orders[0].amountMinor, 4990000);
  assert.ok(Date.parse(paid.paidUntil) - Date.now() > 364 * 86400000);
  await tutor.api("checkout", { ...buy, period: "month" }, 409);
  await tutor.api("checkout", payment(paid), 409);
  const publicSite = await visitor.access("/t/" + slug);
  assert.ok(!(await publicSite.text()).includes(app.screens.parent.message));
  await visitor.api("availability", { slug });
  await tutor.access("/cabinet/crm/manifest.webmanifest");
  w = await tutor.publish(
    await tutor.store(paid, { ...paid.draft, subject: "Живопись" }),
  );
  assert.equal(w.orders.length, 1);
  assert.equal(w.paidUntil, paid.paidUntil);
  assert.deepEqual(await readEvents(teacher), {
    orders: 1,
    consents: 2,
    releases: 2,
  });
  console.log(
    "Два одновременных подтверждения создали одну годовую подписку за 49 900 ₽. Повторная публикация включена.",
  );
  const { id } = await tutor.api("student", {
    name: "Вера Тестова",
    contact: "child@example.invalid",
  });
  for (const [role, user] of [
    ["student", student],
    ["parent", parent],
  ]) {
    const grant = await tutor.api("grant", { student: id, role });
    await user.api("exchange", { token: grant.link.split("#")[1] });
    const diary = await user.api("portal", {}, 200, "family");
    assert.equal(diary.app.role, role);
    assert.equal(diary.payments, undefined);
    assert.equal(diary.app.screens, undefined);
    await user.access("/cabinet/learn/manifest.webmanifest");
  }
  await expire(teacher);
  w = await space();
  assert.equal(w.active, false);
  assert.equal(w.draft.subject, "Живопись");
  assert.equal(w.slug, null);
  await visitor.access("/t/" + slug, 404);
  await visitor.api("availability", { slug }, 404);
  await tutor.access("/cabinet/crm/manifest.webmanifest", 404);
  await tutor.api("dashboard", {}, 403);
  for (const user of [student, parent]) {
    await user.api("portal", {}, 401, "family");
    await user.access("/cabinet/learn/manifest.webmanifest", 404);
  }
  await tutor.api("publish", payment(w), 402);
  w = await tutor.api("checkout", payment(w));
  assert.equal(w.orders[0].amountMinor, 499000);
  assert.ok(Date.parse(w.paidUntil) - Date.now() < 32 * 86400000);
  await visitor.access("/t/" + slug);
  await parent.api("portal", {}, 200, "family");
  await tutor.api(
    "changeTestPlan",
    { ...payment(w, "crm"), result: "declined" },
    402,
  );
  assert.equal((await space()).plan, "full");
  await parent.api("portal", {}, 200, "family");
  w = await tutor.subscribe("crm");
  assert.equal(w.orders[0].amountMinor, 299000);
  await student.api("portal", {}, 200, "family");
  await parent.api("portal", {}, 401, "family");
  await student.access("/cabinet/learn/manifest.webmanifest", 404);
  w = await tutor.subscribe("site");
  assert.equal(w.orders[0].amountMinor, 99000);
  await student.api("portal", {}, 401, "family");
  await visitor.access("/t/" + slug);
  await visitor.api("availability", { slug }, 404);
  console.log(
    "Срок истёк, доступ приостановлен. Продление и переходы по тарифам сохраняют черновик и ограничивают доступ по ролям.",
  );
} finally {
  await Promise.all([tutor, student, parent, visitor].map((a) => a.close()));
  await pool.end();
}
