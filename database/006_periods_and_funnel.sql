alter table demo_orders add column period text not null default 'month' check (period in ('month','year'));
-- Only the first occurrence of each milestone. No form values or click logs.
create table studio_steps (
  teacher uuid not null references workspaces(teacher) on delete cascade,
  step text not null check (step in ('edited','app','preview','pricing','checkout','declined')),
  reached_at timestamptz not null default now(),
  primary key (teacher,step)
);
