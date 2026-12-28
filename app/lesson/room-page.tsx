import { cookies } from "next/headers";
import { ownerCookie, familyCookie } from "../../lib/account";
import { Problem } from "../../lib/db";
import type { RoomInfo } from "../../lib/classroom-model";
import { invoke } from "../../lib/invoke";
import { Logo } from "../../ui/Basics";
import { Classroom } from "../../ui/Classroom";

export async function LessonRoom({
  lesson,
  as,
}: {
  lesson: string;
  as: "owner" | "family";
}) {
  const jar = await cookies();
  const back = as === "family" ? "/cabinet/learn" : "/cabinet/crm";
  let room: RoomInfo;
  try {
    const reply = await invoke("action", {
      ownerKey: jar.get(ownerCookie)?.value || "",
      familyKey: jar.get(familyCookie)?.value || "",
      ip: "internal",
      x: { action: "roomInfo", lesson, as },
    });
    room = reply.body as RoomInfo;
  } catch (e) {
    if (!(e instanceof Problem)) throw e;
    return (
      <main className="work">
        <div className="w-auth">
          <Logo />
          <section>
            <h1>Вход на занятие</h1>
            <p>{e.message}</p>
            <a className="w-button" href={back}>
              Вернуться в кабинет
            </a>
          </section>
        </div>
      </main>
    );
  }
  return <Classroom initial={room} lesson={lesson} back={back} />;
}
