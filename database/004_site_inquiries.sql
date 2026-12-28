-- An inquiry is a request to talk, never a reservation or an enrolled pupil.
create table site_inquiries (
  id uuid primary key default gen_random_uuid(),
  teacher uuid not null references workspaces(teacher) on delete cascade,
  request_key uuid not null,
  created_at timestamptz not null default now(),
  revision integer not null,
  edition text not null,
  name text not null,
  contact text not null,
  goal text not null,
  subject text not null,
  status text not null default 'new' check (status in ('new','contacted','archived','converted')),
  student uuid references people(id),
  unique (teacher, request_key),
  check ((status = 'converted') = (student is not null))
);
create index site_inquiries_inbox on site_inquiries(teacher, status, created_at desc);
