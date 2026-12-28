import { currentAccess } from "../../lib/server";
import { pilotMode } from "../../lib/db";
import { Documents } from "../../ui/Documents";
import { Logo } from "../../ui/Basics";
import { Pricing } from "../../ui/Pricing";
import "../../ui/account.css";
export const metadata = { title: "Тарифы" };
export default async function Page() {
  const access = await currentAccess();
  return (
    <main className="work">
      <div className="account">
        <header className="w-flex spread">
          <Logo />
          <div className="w-flex">
            <a className="w-button quiet" href={access ? "/account" : "/login"}>
              {access ? "Аккаунт" : "Войти"}
            </a>
            <a className="w-button bright" href="/studio">
              {access ? "Мой сайт" : "Конструктор"}
            </a>
          </div>
        </header>
        <Pricing
          signed={!!access}
          active={access?.active ? access.plan : undefined}
          pilot={pilotMode}
        />
        <Documents />
      </div>
    </main>
  );
}
