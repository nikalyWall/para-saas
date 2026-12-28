import { randomUUID } from "node:crypto";
import { recordId, type DB, env, ok, num, str } from "./db";
import {
  type Shape,
  type Actor,
  type RoomInfo,
  drawingTools,
  inkColors,
  offerFirst,
} from "./classroom-model";
import { entitled } from "./plans";

function shapeOf(v: Shape): Shape {
  const valid = "Проверьте фигуру на доске";
  ok(
    v && drawingTools.includes(v.tool) && inkColors.includes(v.color),
    valid,
    400,
  );
  const pts = v.points;
  ok(
    Array.isArray(pts) &&
      pts.length >= 2 &&
      pts.length <= 2048 &&
      pts.length % 2 === 0 &&
      pts.every(
        (p, i) =>
          Number.isInteger(p) && p >= 0 && p <= (i % 2 === 0 ? 1200 : 720),
      ),
    valid,
    400,
  );
  const { tool, color } = v;
  if (tool !== "pen") ok(pts.length === (tool === "text" ? 2 : 4), valid, 400);
  return {
    tool,
    color,
    width: num(v.width, 1, 16),
    points: pts,
    ...(tool === "text" && { label: str(v.label, 160) }),
  };
}
function ice(): RTCIceServer[] {
  if (!env.PARA_ICE_SERVERS) return [];
  try {
    const entries = JSON.parse(env.PARA_ICE_SERVERS);
    if (!Array.isArray(entries)) return [];
    return entries.slice(0, 8).flatMap(({ urls, username, credential }) => {
      const list = [urls]
        .flat()
        .filter(
          (url) => typeof url === "string" && /^(stuns?|turns?):/i.test(url),
        );
      if (!list.length) return [];
      return [
        {
          urls: list,
          ...(typeof username === "string" && typeof credential === "string"
            ? { username, credential }
            : {}),
        },
      ];
    });
  } catch {
    return [];
  }
}
async function board(d: DB, lesson: string, a: Actor, x: Record<string, any>) {
  ok(a.role !== "parent", "Родитель может только наблюдать");
  const op = x.op;
  ok(
    op === "draw" || op === "remove" || op === "clear",
    "Выберите действие с доской",
    400,
  );
  const id = op === "clear" ? randomUUID() : recordId(x.id);
  if (op === "clear") {
    ok(a.role === "teacher" && x.confirm === true, "Подтвердите очистку доски");
    await d.rows("delete from board_events where lesson=$1", [lesson]);
  } else if (op === "remove") {
    const prev = await d.one(
      "select author from board_events where lesson=$1 and shape_id=$2 and op='draw'",
      [lesson, id],
    );
    ok(
      prev && (a.role === "teacher" || prev.author === a.role),
      "Можно стирать только свои записи",
    );
  } else {
    const count = await d.one(
      "select count(*) n from board_events where lesson=$1 and op='draw'",
      [lesson],
    );
    ok(
      count.n < 2000,
      "Доска заполнена. Сохраните рисунок и очистите доску.",
      409,
    );
  }
  const inserted = await d.one(
    "insert into board_events(lesson,author,op,shape_id,shape) values($1,$2,$3,$4,$5) on conflict do nothing returning seq::float8 seq",
    [
      lesson,
      a.role,
      op,
      id,
      op === "draw" ? JSON.stringify(shapeOf(x.shape)) : null,
    ],
  );
  const receipt =
    inserted ??
    (await d.one(
      "select seq::float8 seq from board_events where lesson=$1 and shape_id=$2 and op=$3",
      [lesson, id, op],
    ));
  return { ok: true, seq: receipt.seq };
}
export async function classroom(d: DB, a: Actor, x: Record<string, any>) {
  const lesson = recordId(x.lesson);
  const l = await d.one(
    `select l.status,l.meeting,l.subject,l.begins,l.minutes,t.name teacher,s.name student,t.zone,
    r.opened
    from lessons l join people t on t.id=l.teacher join people s on s.id=l.student
      left join lesson_rooms r on r.lesson=l.id
    where l.teacher=$1 and l.id=$2 and ($3::uuid is null or l.student=$3)`,
    [a.teacher, lesson, a.student || null],
  );
  ok(l, "Занятие не найдено", 404);
  if (x.action === "roomArchive") {
    ok(
      l.status === "done" || (l.status === "planned" && !l.opened),
      "Доска появится в материалах после завершения урока",
      409,
    );
    const after = num(x.after ?? 0, 0, Number.MAX_SAFE_INTEGER);
    const { version } = await d.one(
      "select max(seq)::float8 version from board_events where lesson=$1",
      [lesson],
    );
    ok(version, "На доске ещё нет записей", 404);
    if (after)
      ok(
        x.workspace === a.workspace && x.version === version,
        "Доска изменилась. Откройте её заново.",
        409,
      );
    const rows = await d.rows(
      `select seq::float8 seq,shape_id id,shape,author from board_events e
      where e.lesson=$1 and e.seq>$2 and e.op='draw'
        and not exists(select 1 from board_events del where del.lesson=e.lesson and del.op='remove' and del.shape_id=e.shape_id)
      order by e.seq limit 101`,
      [lesson, after],
    );
    const marks = rows.slice(0, 100);
    ok(marks.length, "На доске нет записей", 404);
    return {
      role: a.role,
      workspace: a.workspace,
      subject: l.subject,
      zone: l.zone,
      begins: l.begins.toISOString(),
      version,
      marks,
      after: rows.length > 100 ? marks.at(-1)!.seq : null,
    };
  }
  ok(
    l.meeting === "online" && l.status === "planned",
    "Комната доступна для запланированного онлайн-урока",
    410,
  );
  const { role, workspace } = a;
  const parentPlan = entitled(a.plan, "portal");
  const info: RoomInfo = {
    workspace,
    role,
    teacher: l.teacher,
    student: l.student,
    subject: l.subject,
    begins: l.begins.toISOString(),
    zone: l.zone,
    minutes: l.minutes,
    parentPlan,
    opened: l.opened?.toISOString() || null,
  };
  if (x.action === "roomInfo") return info;
  ok(x.workspace === workspace, "Обновите страницу урока", 409);
  if (x.action === "roomJoin") {
    ok(
      typeof x.media === "boolean" && (role !== "parent" || !x.media),
      "Родитель может только наблюдать",
    );
    if (role === "teacher") {
      const row = await d.one(
        `insert into lesson_rooms(lesson,opened) values($1,now())
        on conflict(lesson) do update set opened=coalesce(lesson_rooms.opened,now()) returning opened`,
        [lesson],
      );
      info.opened = row.opened.toISOString();
    } else {
      ok(info.opened, "Репетитор ещё не начал урок", 409);
      ok(role !== "parent" || parentPlan);
    }
    await d.rows("delete from room_seats where lesson=$1 and role=$2", [
      lesson,
      role,
    ]);
    const seat = await d.one(
      "insert into room_seats(lesson,role,viewer,media) values($1,$2,$3,$4) returning device",
      [lesson, role, workspace, x.media],
    );
    return { ...info, device: seat.device, ice: ice() };
  }
  const device = recordId(x.device);
  if (x.action === "roomLeave") {
    await d.rows(
      "delete from room_seats where lesson=$1 and role=$2 and device=$3 and viewer=$4",
      [lesson, role, device, workspace],
    );
    return { ok: true };
  }
  ok(info.opened, "Урок завершён репетитором", 410);
  ok(role !== "parent" || parentPlan);
  const seat = await d.one(
    `update room_seats set seen_at=now() where lesson=$1 and role=$2 and device=$3
     and viewer=$4 and seen_at>now()-interval '45 seconds' returning device`,
    [lesson, role, device, workspace],
  );
  ok(
    seat,
    "Соединение закрыто или эта роль открыта на другом устройстве. Войдите заново.",
    410,
  );
  switch (x.action) {
    case "roomEnd":
      ok(role === "teacher");
      await d.rows("update lesson_rooms set opened=null where lesson=$1", [
        lesson,
      ]);
      await d.rows("delete from room_seats where lesson=$1", [lesson]);
      return { ok: true };
    case "roomBoard":
      return board(d, lesson, a, x);
    case "roomSignal": {
      const target = recordId(x.target);
      const peer = await d.one(
        "select role from room_seats where device=$1 and lesson=$2 and role<>$3 and seen_at>now()-interval '15 seconds'",
        [target, lesson, role],
      );
      ok(peer, "Собеседник вышел", 409);
      const type = offerFirst(role, peer.role) ? "offer" : "answer";
      ok(x.signal?.type === type, "Недопустимый сигнал", 400);
      const sdp = x.signal.sdp;
      ok(
        typeof sdp === "string" && sdp.length < 65536 && sdp.startsWith("v=0"),
        "Проверьте соединение",
        400,
      );
      if (role === "parent")
        ok(
          !/^a=send(?:recv|only)/m.test(sdp) && /^a=recvonly/m.test(sdp),
          "Родитель может только смотреть",
        );
      await d.rows(
        "insert into room_signals(sender,recipient,signal) values($1,$2,$3)",
        [device, target, JSON.stringify({ type, sdp })],
      );
      return { ok: true };
    }
    case "roomSync": {
      const after = num(x.after, 0, Number.MAX_SAFE_INTEGER);
      const received = num(x.received, 0, Number.MAX_SAFE_INTEGER);
      await d.rows(
        "delete from room_signals where recipient=$1 and (id<=$2 or created_at<now()-interval '1 minute')",
        [device, received],
      );
      await d.rows(
        "delete from room_seats where lesson=$1 and seen_at<now()-interval '45 seconds'",
        [lesson],
      );
      const seats = await d.rows(
        "select device,role,media from room_seats where lesson=$1 and seen_at>now()-interval '15 seconds'",
        [lesson],
      );
      const signals = await d.rows(
        "select id::float8 id,sender,signal from room_signals where recipient=$1 and id>$2 order by id limit 8",
        [device, received],
      );
      const events = await d.rows(
        "select seq::float8 seq,author,op,shape_id id,shape from board_events where lesson=$1 and seq>$2 order by seq limit 100",
        [lesson, after],
      );
      return { seats, signals, events };
    }
    default:
      ok(false, "Неизвестная команда урока", 400);
  }
}
