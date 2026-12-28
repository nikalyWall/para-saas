-- A period covers the whole workspace, including all versions published during it.
alter table workspaces add column paid_until timestamptz;
alter table workspaces add column paid_plan text check (paid_plan in ('site','crm','full'));
create table demo_orders (
  teacher uuid not null references workspaces(teacher),
  order_key uuid not null,
  plan text not null check (plan in ('site','crm','full')),
  amount_minor integer not null check (amount_minor > 0),
  revision integer not null,
  operation text not null check(operation in ('checkout','changeTestPlan')),
  created_at timestamptz not null default now(),
  paid_until timestamptz not null,
  primary key (teacher,order_key)
);
create index demo_orders_by_teacher on demo_orders(teacher,created_at desc);
