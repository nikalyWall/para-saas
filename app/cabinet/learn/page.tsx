import { cookies } from "next/headers";
import { familyCookie } from "../../../lib/account";
import { invoke } from "../../../lib/invoke";
import { AppEntry, overview, type AppParams } from "../../../ui/AppEntry";
import { RegisterApp } from "../../../ui/Install";
import { Logo } from "../../../ui/Basics";
import { Portal, type Diary } from "../../../ui/Portal";
export const metadata = { title: "Дневник" };
export default async function Page({
  searchParams,
}: {
  searchParams: AppParams;
}) {
  const raw = (await cookies()).get(familyCookie)?.value;
  const state = raw ? await invoke("diary", raw) : null;
  if (!state)
    return (
      <main className="work">
        <RegisterApp role="learn" enabled={false} />
        <div className="w-auth">
          <Logo />
          <section>
            <h1>Вход по приглашению</h1>
            <p>
              Откройте ссылку, которую прислал преподаватель. Для ученика и
              родителя нужны разные приглашения.
            </p>
            <p>Если срок доступа закончился, попросите новую ссылку.</p>
            <a href="/login?to=crm" className="w-link">
              Я преподаватель
            </a>
          </section>
        </div>
      </main>
    );
  const initial: Diary = JSON.parse(JSON.stringify(state));
  return (
    <AppEntry
      view={initial.app}
      params={searchParams}
      role="learn"
      summary={overview(initial)}
    >
      <Portal initial={initial} />
    </AppEntry>
  );
}
