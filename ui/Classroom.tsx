"use client";
import { useState, useRef, useEffect } from "react";
import {
  ArrowLeft,
  Check,
  Eye,
  Mic,
  MicOff,
  PhoneOff,
  Presentation,
  RefreshCw,
  Video,
  VideoOff,
  Volume2,
} from "lucide-react";
import GlassButton from "@/components/liquid-glass/glass-button";
import GlassCard from "@/components/liquid-glass/glass-card";
import { type AppRole, roleNames } from "../lib/app-design";
import {
  type RoomInfo,
  type Joined,
  type Mark,
  type RoomUpdate,
  type Seat,
  applyEvents,
} from "../lib/classroom-model";
import { post, ApiError, message } from "../lib/client";
import { duration, local } from "../lib/shared";
import { Alert, Logo, Sheet } from "./Basics";
import { mediaLinks } from "./lesson-media";
import { Board } from "./Board";
import "./classroom.css";

type Streams = Partial<Record<AppRole, MediaStream | null>>;
const stop = (stream?: MediaStream | null) =>
  stream?.getTracks().forEach((t) => t.stop());

function Tile({
  name,
  role,
  own,
  online,
  stream,
}: {
  name: string;
  role: AppRole;
  own: boolean;
  online: boolean;
  stream?: MediaStream | null;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [blocked, sound] = useState(false);
  useEffect(() => {
    const el = video.current;
    if (!el || !stream) return;
    let active = true;
    el.srcObject = stream;
    el.play()
      .then(() => {
        if (active) sound(false);
      })
      .catch(() => {
        if (active) sound(true);
      });
    return () => {
      active = false;
      el.srcObject = null;
    };
  }, [stream]);
  return (
    <div className="class-tile" data-participant={role} data-online={online}>
      {stream ? (
        <video
          ref={video}
          aria-label={roleNames[role]}
          muted={own}
          autoPlay
          playsInline
          data-self={own}
        />
      ) : (
        <div className="class-avatar">{name.charAt(0).toUpperCase()}</div>
      )}
      <span>
        <i />
        {own ? "Вы" : name}
      </span>
      {blocked && (
        <button
          onClick={() =>
            video.current
              ?.play()
              .then(() => sound(false))
              .catch(() => {})
          }
        >
          <Volume2 />
          Включить звук
        </button>
      )}
    </div>
  );
}

export function Classroom({
  initial,
  lesson,
  back,
}: {
  initial: RoomInfo;
  lesson: string;
  back: string;
}) {
  const { workspace, role, subject, zone, begins, minutes, teacher, student } =
    initial;
  const [open, ready] = useState(!!initial.opened);
  const [joined, set] = useState<Joined | null>(null);
  const [working, busy] = useState(false);
  const [error, warn] = useState("");
  const [retrying, retry] = useState(false);
  const [seats, update] = useState<Seat[]>([]);
  const [marks, draw] = useState<Mark[]>([]);
  const [boardSequence, advance] = useState(0);
  const [streams, show] = useState<Streams>({});
  const [mic, talk] = useState(false),
    [camera, view] = useState(false);
  const [ending, ask] = useState(false);
  const own = useRef<MediaStream | null>(null);
  const mounted = useRef(true);
  const requestedStream = useRef<MediaStream | null>(null);
  const seat = useRef<Joined | null>(null);
  const as = role === "teacher" ? "owner" : "family";
  const auth = { workspace, lesson };
  const observer = role === "parent";
  const time = local(begins, zone).toFormat("d MMMM, HH:mm");
  const presence = seats.some((s) => s.role === "parent");
  const supported = role === "teacher" || open;
  function reset() {
    seat.current = null;
    stop(own.current);
    own.current = null;
    set(null);
    show({});
    draw([]);
    advance(0);
    update([]);
    ask(false);
    retry(false);
    talk(false);
    view(false);
  }
  async function join(video: boolean) {
    if (working || !supported) return;
    busy(true);
    warn("");
    let stream: MediaStream | null = null;
    try {
      if (video && !observer) {
        if (!navigator.mediaDevices?.getUserMedia)
          throw new Error(
            "Камера недоступна. Откройте урок через HTTPS или войдите без камеры.",
          );
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 960 },
            height: { ideal: 540 },
            facingMode: "user",
          },
          audio: { echoCancellation: true, noiseSuppression: true },
        });
      }
      if (!mounted.current) {
        stop(stream);
        return;
      }
      requestedStream.current = stream;
      const result = await post<Joined>(
        "roomJoin",
        { ...auth, media: !!stream },
        as,
      );
      if (!mounted.current) {
        stop(stream);
        return;
      }
      stop(own.current);
      own.current = stream;
      seat.current = result;
      show({});
      update([]);
      draw([]);
      advance(0);
      set(result);
      ready(true);
      talk(!!stream);
      view(!!stream);
      retry(false);
    } catch (e) {
      stop(stream);
      warn(
        e instanceof DOMException
          ? "Проверьте доступ к камере и микрофону. Можно войти без них и работать на доске."
          : message(e),
      );
    } finally {
      requestedStream.current = null;
      busy(false);
    }
  }
  useEffect(() => {
    if (joined || role === "teacher") return;
    let live = true;
    async function check() {
      try {
        const r = await post<RoomInfo>("roomInfo", auth, as);
        if (live) ready(!!r.opened);
      } catch (e) {
        if (live) warn(message(e));
      }
    }
    const timer = setInterval(check, 3000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [joined, as, role, lesson, workspace]);

  useEffect(() => {
    if (!joined) return;
    const { device } = joined;
    let active = true,
      after = 0,
      received = 0,
      last = Date.now();
    let timer: ReturnType<typeof setTimeout>;
    const peers = mediaLinks(
      lesson,
      joined,
      own.current,
      (who, stream) => {
        if (active) show((prev) => ({ ...prev, [who]: stream }));
      },
      (note) => {
        if (active) warn(note);
      },
    );
    async function sync() {
      let delay = 650;
      try {
        const data = await post<RoomUpdate>(
          "roomSync",
          { ...auth, device, after, received },
          as,
        );
        if (!active) return;
        retry(false);
        last = Date.now();
        update((prev) =>
          JSON.stringify(prev) === JSON.stringify(data.seats)
            ? prev
            : data.seats,
        );
        if (data.events.length) {
          draw((prev) => applyEvents(prev, data.events));
          after = data.events.at(-1)!.seq;
          advance(after);
          if (data.events.length === 100) delay = 0;
        }
        peers.sync(data);
        received = data.signals.at(-1)?.id ?? received;
      } catch (e) {
        if (!active) return;
        if (
          (e instanceof ApiError &&
            [400, 401, 403, 404, 409, 410].includes(e.status)) ||
          Date.now() - last > 13000
        ) {
          reset();
          warn(message(e));
          if (role !== "teacher") ready(false);
          return;
        }
        retry(true);
        delay = 1300;
      }
      if (active) timer = setTimeout(sync, delay);
    }
    // Close media locally even when an interrupted fetch cannot return a
    // denial after a revoked invitation, a lost signal or the end of class.
    const guard = setInterval(() => {
      if (active && Date.now() - last > 15_000) {
        active = false;
        clearTimeout(timer);
        peers.close();
        reset();
        if (role !== "teacher") ready(false);
        warn("Связь с классом прервалась. Войдите в урок заново.");
      }
    }, 1000);
    function hide() {
      if (seat.current?.device !== device) return;
      active = false;
      clearInterval(guard);
      clearTimeout(timer);
      peers.close();
      stop(own.current);
      const body = JSON.stringify({ ...auth, as, action: "roomLeave", device });
      navigator.sendBeacon?.(
        "/api",
        new Blob([body], { type: "application/json" }),
      );
    }
    function restore(e: PageTransitionEvent) {
      if (e.persisted) location.reload();
    }
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", restore);
    void sync();
    return () => {
      active = false;
      clearInterval(guard);
      clearTimeout(timer);
      peers.close();
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", restore);
    };
  }, [joined, as, lesson, workspace, role]);
  useEffect(() => {
    mounted.current = true;
    const finish = () => {
      mounted.current = false;
      stop(own.current);
      stop(requestedStream.current);
    };
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) mounted.current = true;
    };
    window.addEventListener("pagehide", finish);
    window.addEventListener("pageshow", restore);
    return () => {
      finish();
      window.removeEventListener("pagehide", finish);
      window.removeEventListener("pageshow", restore);
    };
  }, []);
  async function action(key: string, body: Record<string, unknown> = {}) {
    try {
      return await post<{ ok: true; seq?: number }>(
        key,
        { ...auth, device: joined?.device, ...body },
        as,
      );
    } catch (e) {
      warn(message(e));
      return false as const;
    }
  }
  async function leave(end = false) {
    if (working) return;
    busy(true);
    if (!end) stop(own.current);
    const ok = await action(end ? "roomEnd" : "roomLeave");
    busy(false);
    if (!ok && end) {
      ask(false);
      return;
    }
    reset();
    location.assign(back);
  }
  const muted = (kind: "audio" | "video") => {
    const audio = kind === "audio";
    const next = audio ? !mic : !camera;
    own.current
      ?.getTracks()
      .filter((t) => t.kind === kind)
      .forEach((t) => {
        t.enabled = next;
      });
    if (audio) talk(next);
    else view(next);
  };
  return (
    <main className="work class-room dark">
      <header className="class-bar">
        <Logo href={back} />
        <div className="class-subject">
          <strong>{subject}</strong>
          <small>
            {time} · {duration(minutes)}
          </small>
        </div>
        {joined ? (
          <button
            className="class-exit"
            disabled={working}
            onClick={() => (role === "teacher" ? ask(true) : leave())}
          >
            <PhoneOff />
            Выйти
          </button>
        ) : (
          <a className="class-back" href={back}>
            <ArrowLeft /> В кабинет
          </a>
        )}
      </header>
      {!joined ? (
        <section className="class-entry">
          <GlassCard className="class-join">
            <div className="class-label">
              <Presentation /> Виртуальный класс
            </div>
            <h1>{subject}</h1>
            <p>
              {time} · {zone === "Europe/Moscow" ? "МСК" : zone} ·{" "}
              {duration(minutes)}
            </p>
            <div className="class-pair">
              <span>
                {teacher}
                <small>Репетитор</small>
              </span>
              <span>
                {student}
                <small>Ученик</small>
              </span>
            </div>
            {observer ? (
              <p>
                Вы наблюдаете за уроком. Участники увидят ваш вход. Камера и
                микрофон останутся выключенными.
              </p>
            ) : (
              <p>
                Видео и звук не записываются. Доска сохраняется у этого урока.
                {initial.parentPlan
                  ? " Приглашённый родитель может подключиться как наблюдатель."
                  : ""}
              </p>
            )}
            <Alert error={error} />
            {!supported ? (
              <div className="class-label" role="status">
                <i />
                Ждём начала урока
              </div>
            ) : (
              <div className="class-start">
                <GlassButton
                  size="lg"
                  className="class-go"
                  disabled={working}
                  material="tinted"
                  onClick={() => join(!observer)}
                  icon={observer ? <Eye /> : <Video />}
                  iconPosition="start"
                >
                  {observer
                    ? "Наблюдать за уроком"
                    : role === "teacher"
                      ? "Начать видеоурок"
                      : "Войти с видео"}
                </GlassButton>
                {!observer && (
                  <button
                    type="button"
                    className="class-back"
                    disabled={working}
                    onClick={() => join(false)}
                  >
                    Без камеры и микрофона
                  </button>
                )}
              </div>
            )}
          </GlassCard>
        </section>
      ) : (
        <>
          <div className="class-status" aria-live="polite">
            <span>
              <i />
              {retrying ? "Восстанавливаем связь" : "В эфире"}
            </span>
            {presence && (
              <span className="class-watcher">
                <Eye />
                {observer
                  ? "Вы наблюдаете за уроком"
                  : "Родитель наблюдает за уроком"}
              </span>
            )}
          </div>
          {error && (
            <div className="class-warning">
              <Alert error={error} />
              <button type="button" onClick={() => warn("")}>
                Скрыть
              </button>
            </div>
          )}
          <div className="class-grid">
            <Board
              marks={marks}
              sequence={boardSequence}
              role={role}
              send={(op) => action("roomBoard", op)}
            />
            <aside className="class-video" aria-label="Участники урока">
              {(["teacher", "student"] as const).map((who) => (
                <Tile
                  key={who}
                  role={who}
                  name={who === "teacher" ? teacher : student}
                  own={role === who}
                  online={seats.some((s) => s.role === who)}
                  stream={role === who ? own.current : streams[who]}
                />
              ))}
              <div className="class-controls">
                {!observer && own.current && (
                  <>
                    <button
                      type="button"
                      title={mic ? "Выключить микрофон" : "Включить микрофон"}
                      aria-label={
                        mic ? "Выключить микрофон" : "Включить микрофон"
                      }
                      aria-pressed={mic}
                      onClick={() => muted("audio")}
                    >
                      {mic ? <Mic /> : <MicOff />}
                    </button>
                    <button
                      type="button"
                      title={camera ? "Выключить камеру" : "Включить камеру"}
                      aria-label={
                        camera ? "Выключить камеру" : "Включить камеру"
                      }
                      aria-pressed={camera}
                      onClick={() => muted("video")}
                    >
                      {camera ? <Video /> : <VideoOff />}
                    </button>
                  </>
                )}
                {!observer && !own.current && (
                  <GlassButton
                    disabled={working}
                    onClick={() => join(true)}
                    className="class-enable"
                  >
                    Включить видео
                  </GlassButton>
                )}
                <button
                  type="button"
                  disabled={working}
                  title="Переподключиться"
                  aria-label="Переподключиться"
                  onClick={() => join(!!own.current)}
                >
                  <RefreshCw />
                </button>
              </div>
              <div className="class-people">
                {(
                  [
                    "teacher",
                    "student",
                    ...(initial.parentPlan ? (["parent"] as const) : []),
                  ] as const
                ).map((r) => {
                  const present = seats.some((s) => s.role === r);
                  return (
                    <div key={r} data-here={present}>
                      <span>
                        {roleNames[r]}
                        {role === r ? " · вы" : ""}
                      </span>
                      <small>
                        {present ? (
                          <>
                            <Check /> На уроке
                          </>
                        ) : (
                          "Вне урока"
                        )}
                      </small>
                    </div>
                  );
                })}
              </div>
            </aside>
          </div>
          {ending && (
            <Sheet title="Закончить урок?" close={() => ask(false)}>
              <p>
                Видеосвязь завершится у всех, записи на доске сохранятся.
                Фактическое время можно отметить в расписании.
              </p>
              <button
                type="button"
                className="w-button danger"
                disabled={working}
                onClick={() => leave(true)}
              >
                Завершить для всех
              </button>
              <button
                type="button"
                className="w-button"
                disabled={working}
                onClick={() => leave()}
              >
                Выйти только мне
              </button>
            </Sheet>
          )}
        </>
      )}
    </main>
  );
}
