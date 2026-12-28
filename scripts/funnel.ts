import fs from "node:fs";

async function main() {
  if (fs.existsSync(".env.local")) process.loadEnvFile(".env.local");
  const { tx, pool } = await import("../lib/db");
  try {
    const rows = await tx((d) =>
      d.one(`
      with reached as (
        select teacher, array_agg(step) as steps from studio_steps group by teacher
      ), accounts as (
        select w.teacher, coalesce(r.steps,'{}') as steps,
          exists(select 1 from demo_orders o where o.teacher=w.teacher) paid,
          exists(select 1 from releases v where v.teacher=w.teacher) published
        from workspaces w left join reached r using(teacher)
      ) select count(*)::int people,
        count(*) filter(where 'edited'=any(steps))::int edited,
        count(*) filter(where 'app'=any(steps))::int app,
        count(*) filter(where 'preview'=any(steps))::int preview,
        count(*) filter(where 'pricing'=any(steps))::int pricing,
        count(*) filter(where 'checkout'=any(steps))::int checkout,
        count(*) filter(where 'declined'=any(steps))::int declined,
        count(*) filter(where paid)::int paid,
        count(*) filter(where published)::int published
      from accounts`),
    );
    const steps = {
      people: "Регистрация",
      edited: "Правка макета",
      app: "Настройка приложения",
      preview: "Просмотр макета",
      pricing: "Открытие публикации",
      checkout: "Переход в кассу",
      declined: "Проверка отказа",
      paid: "Тестовая оплата",
      published: "Публикация",
    };
    console.log(
      "Пара · учёт по уникальным аккаунтам за всё время. Шаги можно пропускать.",
    );
    console.table(
      Object.entries(steps).map(([id, label]) => ({
        Шаг: label,
        Аккаунтов: rows[id],
        "Доля от регистраций": rows.people
          ? ((100 * rows[id]) / rows.people).toFixed(1) + "%"
          : "—",
      })),
    );
  } finally {
    await pool.end();
  }
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
