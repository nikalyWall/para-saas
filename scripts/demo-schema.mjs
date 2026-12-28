// Print the one-time installation SQL for an empty, private schema. The
// migration runner provides the transaction. It must fail on a name collision.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const files = [
  "001_crm.sql",
  "002_studio.sql",
  "003_demo_confirmations.sql",
  "004_site_inquiries.sql",
  "005_demo_checkout.sql",
  "006_periods_and_funnel.sql",
  "007_classroom.sql",
  "008_learning.sql",
];
console.log(`
create schema para_studio;
revoke all on schema para_studio from public, anon, authenticated, service_role;
create role para_saas_app nologin noinherit nocreatedb nocreaterole nobypassrls;
grant para_saas_app to postgres with inherit false;
set local search_path = para_studio, pg_catalog, extensions;
create table migrations (file text primary key, checksum text not null, applied_at timestamptz default now());`);
for (const file of files) {
  const sql = readFileSync(
    new URL("../database/" + file, import.meta.url),
    "utf8",
  );
  const hash = createHash("sha256").update(sql).digest("hex");
  console.log(sql);
  console.log(
    `insert into migrations(file,checksum) values ('${file}','${hash}');`,
  );
}
console.log(`
revoke all on all tables in schema para_studio from public, anon, authenticated, service_role;
revoke all on all sequences in schema para_studio from public, anon, authenticated, service_role;
grant usage on schema para_studio to para_saas_app;
grant select,insert,update,delete on all tables in schema para_studio to para_saas_app;
grant usage,select on all sequences in schema para_studio to para_saas_app;
revoke all on para_studio.migrations from para_saas_app;
do $$
declare rel text;
begin
  for rel in select tablename from pg_catalog.pg_tables where schemaname='para_studio' loop
    execute format('alter table para_studio.%I enable row level security', rel);
    if rel <> 'migrations' then
      execute format('create policy server_only on para_studio.%I to para_saas_app using (current_user = %L) with check (current_user = %L)', rel, 'para_saas_app', 'para_saas_app');
    end if;
  end loop;
end $$;
`);
