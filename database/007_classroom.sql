-- A classroom belongs to one scheduled lesson, never to a public page.
create table lesson_rooms (
  lesson uuid primary key references lessons(id) on delete cascade,
  opened timestamptz
);
create table room_seats (
  lesson uuid not null references lesson_rooms(lesson) on delete cascade,
  role text not null check (role in ('teacher','student','parent')),
  device uuid unique not null default gen_random_uuid(),
  viewer text not null,
  media boolean not null check (role<>'parent' or not media),
  seen_at timestamptz not null default now(),
  primary key (lesson,role)
);
create index room_seats_activity on room_seats(seen_at);
create table room_signals (
  id bigint generated always as identity primary key,
  sender uuid not null references room_seats(device) on delete cascade,
  recipient uuid not null references room_seats(device) on delete cascade,
  signal jsonb not null, created_at timestamptz not null default now()
);
create index room_signals_queue on room_signals(recipient,id);
create index room_signals_created on room_signals(created_at);
create table board_events (
  seq bigint generated always as identity primary key,
  lesson uuid not null references lesson_rooms(lesson) on delete cascade,
  author text not null check (author in ('teacher','student')),
  op text not null check (op in ('draw','remove','clear')),
  shape_id uuid not null,
  shape jsonb,
  created_at timestamptz not null default now(),
  unique (lesson,shape_id,op)
);
create index board_events_room on board_events(lesson,seq);
