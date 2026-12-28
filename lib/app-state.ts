import { type DB, paidSql, digest } from "./db";
import { projectApp, type AppRole, type AppView } from "./app-design";

// Never include another role's layout in a diary or private navigation manifest.
export async function publishedApp(
  d: DB,
  teacher: string,
  role: AppRole,
): Promise<AppView | null> {
  const row = await d.one(
    `select w.published->'app' app from workspaces w
    where w.teacher=$1 and w.plan='full' and ${paidSql} and w.published->'app'->>'enabled'='true'`,
    [teacher],
  );
  return row
    ? projectApp(row.app, role, digest("pwa:" + teacher).slice(0, 20))
    : null;
}
