import { DateTime } from "luxon";
import type { Actor } from "./classroom-model";
import { recordId, type DB, ok, str } from "./db";
import type { Study, Contents } from "./study-model";
import { externalLink } from "./site";

const sharedWith = `($2::uuid is null or $2=any(m.shared) or exists (
  select 1 from assignments a where a.teacher=m.teacher and a.student=$2 and a.material=m.id
))`;
export async function readStudy(
  d: DB,
  teacher: string,
  student?: string,
): Promise<Study> {
  const values = [teacher, student || null];
  const materials = await d.rows(
    `select m.id,m.title,m.body,m.link,m.photos,m.created_at,m.version ${student ? "" : ",m.shared"}
    from study_materials m where m.teacher=$1 and ${sharedWith} order by m.created_at desc`,
    values,
  );
  const tasks = await d.rows(
    `select a.id,a.lesson,a.title,a.body,a.link,a.photos,a.material,a.created_at,a.due_at,a.version,a.status ${student ? "" : ",a.student"},
      coalesce((select json_agg(json_build_object('version',t.version,'outcome',t.outcome,'body',t.body,
       'link',t.link,'photos',t.photos,'created_at',t.created_at) order by t.version)
       from assignment_turns t where t.task=a.id),'[]'::json) turns
    from assignments a where a.teacher=$1 and ($2::uuid is null or a.student=$2)
    order by (a.status='accepted'),a.due_at,a.created_at desc`,
    values,
  );
  const boards = await d.rows(
    `select l.id,l.subject,l.begins${student ? "" : ",l.student"} from lessons l
    join lesson_rooms r on r.lesson=l.id
    where l.teacher=$1 and ($2::uuid is null or l.student=$2)
      and (l.status='done' or (l.status='planned' and r.opened is null))
      and exists(select 1 from board_events e where e.lesson=l.id and e.op='draw' and not exists(
        select 1 from board_events del where del.lesson=l.id and del.op='remove' and del.shape_id=e.shape_id))
    order by l.begins desc`,
    values,
  );
  return { tasks, materials, boards };
}
async function member(d: DB, teacher: string, input: unknown) {
  const student = recordId(input);
  ok(
    await d.one("select 1 from roster where teacher=$1 and student=$2", [
      teacher,
      student,
    ]),
    "Ученик не найден",
    404,
  );
  return student;
}
async function content(
  d: DB,
  a: Actor,
  x: Record<string, any>,
): Promise<Contents> {
  const body = str(x.body ?? "", 6000, true);
  const link = str(x.link ?? "", 1000, true);
  ok(
    !link || externalLink(link),
    "Проверьте ссылку. Она должна начинаться с https://",
    400,
  );
  const photos: string[] = x.photos ?? [];
  ok(
    Array.isArray(photos) &&
      photos.length <= 4 &&
      new Set(photos).size === photos.length,
    "Выберите до четырёх фотографий",
    400,
  );
  if (photos.length) {
    const files = await d.rows(
      `update study_photos set linked=true
      where teacher=$1 and uploader_student is not distinct from $2::uuid and id=any($3::uuid[]) returning id`,
      [a.teacher, a.student || null, photos.map(recordId)],
    );
    ok(files.length === photos.length, "Используйте свои фотографии");
  }
  return { body, link, photos };
}

export async function studyAction(d: DB, a: Actor, x: Record<string, any>) {
  ok(
    x.workspace === a.workspace,
    "Открыт другой кабинет. Обновите страницу.",
    409,
  );
  const { teacher, role } = a;
  const owner = role === "teacher";
  if (x.action === "studyList") return readStudy(d, teacher, a.student);
  ok(role !== "parent", "Родителю доступен просмотр");
  if (x.action === "studyShare") {
    ok(owner);
    const student = await member(d, teacher, x.student);
    const id = recordId(x.id);
    ok(typeof x.share === "boolean", "Укажите доступ к материалу", 400);
    const row = await d.one(
      `update study_materials set version=version+1,shared=
       case when $3 then array_append(array_remove(shared,$4::uuid),$4::uuid) else array_remove(shared,$4::uuid) end
       where teacher=$1 and id=$2 and version=$5 returning id`,
      [teacher, id, x.share, student, x.version],
    );
    ok(row, "Материал изменился. Обновите список.", 409);
    return { id };
  }
  const { body, link, photos } = await content(d, a, x);
  const filled = body || link || photos.length;
  if (x.action === "studyMaterial") {
    ok(owner);
    ok(filled, "Добавьте текст, ссылку или фотографию", 400);
    const shared = x.student ? [await member(d, teacher, x.student)] : [];
    return d.one(
      "insert into study_materials(teacher,title,body,link,photos,shared) values ($1,$2,$3,$4,$5,$6) returning id",
      [teacher, str(x.title, 110), body, link, photos, shared],
    );
  }
  if (x.action === "studyTask") {
    ok(owner);
    const student = await member(d, teacher, x.student);
    const material = x.material ? recordId(x.material) : null;
    const lesson = x.lesson ? recordId(x.lesson) : null;
    if (material)
      ok(
        await d.one(
          "select 1 from study_materials where id=$1 and teacher=$2",
          [material, teacher],
        ),
        "Материал не найден",
        404,
      );
    if (lesson)
      ok(
        await d.one(
          "select 1 from lessons where id=$1 and teacher=$2 and student=$3 and status in ('planned','done')",
          [lesson, teacher, student],
        ),
        "Занятие не найдено",
        404,
      );
    const { zone } = await d.one("select zone from people where id=$1", [
      teacher,
    ]);
    const raw = str(x.due, 16);
    const fmt = "yyyy-MM-dd'T'HH:mm";
    const due = DateTime.fromFormat(raw, fmt, { zone });
    ok(
      due.isValid && due.toFormat(fmt) === raw && due > d.now,
      "Укажите будущий срок по времени репетитора",
      400,
    );
    ok(filled || material, "Добавьте условие задания или материал", 400);
    return d.one(
      `insert into assignments(teacher,student,lesson,title,body,link,photos,material,due_at) values($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id`,
      [
        teacher,
        student,
        lesson,
        str(x.title, 110),
        body,
        link,
        photos,
        material,
        due.toISO(),
      ],
    );
  }
  const submit = x.action === "studySubmit";
  ok(submit || x.action === "studyReview", "Действие не найдено", 400);
  ok(submit ? role === "student" : owner);
  const id = recordId(x.id);
  const task = await d.one(
    "select status,version from assignments where teacher=$1 and id=$2 and ($3::uuid is null or student=$3) for update",
    [teacher, id, a.student || null],
  );
  ok(task, "Задание не найдено", 404);
  ok(
    task.version === x.version,
    "Задание уже изменилось. Обновите список.",
    409,
  );
  const outcome = submit ? "submitted" : x.outcome;
  if (submit) {
    ok(
      task.status === "assigned" || task.status === "revision",
      "Работа уже сдана",
      409,
    );
    ok(filled, "Добавьте ответ, фотографию или ссылку", 400);
  } else {
    ok(task.status === "submitted", "Дождитесь ответа ученика", 409);
    ok(
      outcome === "accepted" || outcome === "revision",
      "Выберите результат проверки",
      400,
    );
    ok(body, "Напишите комментарий ученику", 400);
  }
  // Late work stays submittable. Both the actual time and feedback survive re-submission.
  await d.rows(
    "insert into assignment_turns(task,version,outcome,body,link,photos) values ($1,$2,$3,$4,$5,$6)",
    [id, task.version + 1, outcome, body, link, photos],
  );
  return d.one(
    "update assignments set status=$2,version=version+1 where id=$1 returning id,version,status",
    [id, outcome],
  );
}

export async function uploadStudyPhoto(d: DB, a: Actor, base64: string) {
  ok(a.role !== "parent", "Родителю доступен просмотр");
  const file = Buffer.from(base64, "base64");
  ok(
    file.byteLength > 0 &&
      file.byteLength <= 1500000 &&
      file.subarray(8, 12).toString() === "WEBP",
    "Фотография не подходит",
    413,
  );
  await d.throttle("study-photo:" + a.workspace, 60);
  await d.rows(
    "delete from study_photos where teacher=$1 and not linked and created_at<now()-interval '1 day'",
    [a.teacher],
  );
  const count = await d.one(
    "select count(*) n from study_photos where teacher=$1",
    [a.teacher],
  );
  ok(count.n < 1000, "Закончилось место для фотографий этого кабинета", 409);
  return d.one(
    "insert into study_photos(teacher,uploader_student,data) values($1,$2,$3) returning id",
    [a.teacher, a.student || null, file],
  );
}

export async function studyPhoto(d: DB, a: Actor, photo: string) {
  const row = await d.one(
    `select p.data from study_photos p where p.teacher=$1 and p.id=$3 and
   ($2::uuid is null or ($4 and p.uploader_student=$2) or
     exists(select 1 from study_materials m where m.teacher=$1 and p.id=any(m.photos) and ${sharedWith})
     or exists(select 1 from assignments a where a.teacher=$1 and a.student=$2 and
       (p.id=any(a.photos) or exists(select 1 from assignment_turns t where t.task=a.id and p.id=any(t.photos)))))`,
    [a.teacher, a.student || null, recordId(photo), a.role === "student"],
  );
  return row ? Buffer.from(row.data).toString("base64") : null;
}
