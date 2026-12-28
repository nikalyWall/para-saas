-- Learning content stays outside every public website snapshot.
create table study_photos (
  id uuid primary key default gen_random_uuid(),
  teacher uuid not null references people(id),
  uploader_student uuid,
  created_at timestamptz not null default now(),
  data bytea not null check(octet_length(data) between 1 and 1500000),
  linked boolean not null default false,
  foreign key (teacher,uploader_student) references roster(teacher,student)
);
create index study_photos_owner on study_photos(teacher,created_at);
create table study_materials (
  id uuid primary key default gen_random_uuid(),
  teacher uuid not null references people(id),
  title text not null, body text not null, link text not null,
  photos uuid[] not null default '{}', shared uuid[] not null default '{}',
  created_at timestamptz not null default now(), version int not null default 1,
  unique(teacher,id)
);
create index study_resources_teacher on study_materials(teacher,created_at);
create table assignments (
  id uuid primary key default gen_random_uuid(),
  teacher uuid not null, student uuid not null,
  lesson uuid references lessons(id) on delete set null,
  material uuid, title text not null, body text not null, link text not null,
  photos uuid[] not null default '{}',
  due_at timestamptz not null, created_at timestamptz not null default now(),
  status text not null default 'assigned' check(status in ('assigned','submitted','revision','accepted')),
  version int not null default 1,
  foreign key (teacher,student) references roster(teacher,student),
  foreign key (teacher,material) references study_materials(teacher,id)
);
create index assignments_owner on assignments(teacher,student,due_at);
create index assignments_material on assignments(material);
create table assignment_turns (
  task uuid not null references assignments(id) on delete cascade,
  version int not null, outcome text not null check(outcome in ('submitted','revision','accepted')),
  body text not null, link text not null,
  photos uuid[] not null default '{}', created_at timestamptz not null default now(),
  primary key(task,version)
);
