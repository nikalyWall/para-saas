"use client";
import { Documents } from "./Documents";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowUpRight, ChevronRight, LockKeyhole } from "lucide-react";
import {
  entitled,
  plans,
  planDate,
  rub,
  type Plan,
  type TestPurchase,
  type Period,
} from "../lib/plans";
import type { Space } from "../lib/site";
import { post, message } from "../lib/client";
import { Checkout } from "./Checkout";
import { Pricing } from "./Pricing";
import { Logo, Pass, Sheet, Alert, Exit } from "./Basics";
import "./account.css";

export function Account({
  initial,
  suggested,
  annual,
}: {
  annual: boolean;
  initial: Space;
  suggested: Plan | null;
}) {
  const [w, setSpace] = useState(initial);
  const [period, setPeriod] = useState<Period>(
    annual
      ? "year"
      : suggested
        ? "month"
        : initial.orders[0]?.period || "month",
  );
  const [plan, activate] = useState(w.plan),
    [request, setRequest] = useState(w.requested);
  const [target, choose] = useState<Plan | null>(
      suggested !== w.plan && suggested !== w.requested ? suggested : null,
    ),
    [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [note, notify] = useState("");
  const [change, toggle] = useState(false);
  useEffect(() => {
    if (!initial.active && initial.pilot && suggested) {
      location.replace(
        "/studio?tab=publish&plan=" + suggested + (annual ? "&term=year" : ""),
      );
      return;
    }
    if (suggested) history.replaceState(history.state, "", "/account#plans");
  }, [suggested]);
  async function pay(test: TestPurchase) {
    wait(true);
    warn("");
    try {
      const latest = await post<Space>("changeTestPlan", {
        ...test,
        previous: plan,
        workspace: w.teacher,
        revision: w.revision,
      });
      setSpace(latest);
      activate(latest.plan);
      choose(null);
      setRequest(null);
      notify(
        "Тариф «" + plans[latest.plan].title + "» подключён. Списаний нет.",
      );
    } catch (e) {
      warn(message(e));
    } finally {
      wait(false);
    }
  }
  async function confirm() {
    if (!target) return;
    wait(true);
    warn("");
    try {
      const r = await post("plan", { plan: target, workspace: w.teacher });
      notify(
        r.requested
          ? "Заявка на смену тарифа сохранена. Текущий тариф действует до подтверждения."
          : r.plan === plan
            ? "Заявка отменена."
            : "Тариф «" + plans[target].title + "» подключён. Списаний нет.",
      );
      setRequest(r.requested);
      activate(r.plan);
      choose(null);
    } catch (e) {
      warn(message(e));
    } finally {
      wait(false);
    }
  }
  async function password(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    wait(true);
    warn("");
    try {
      await post("password", {
        workspace: w.teacher,
        ...Object.fromEntries(new FormData(e.currentTarget)),
      });
      toggle(false);
      notify("Пароль изменён. Остальные сеансы завершены.");
      window.scrollTo(0, 0);
    } catch (e) {
      warn(message(e));
    } finally {
      wait(false);
    }
  }
  const close = () => {
    if (!busy) {
      warn("");
      toggle(false);
      choose(null);
    }
  };
  return (
    <main className="work">
      <div className="account">
        <header className="w-flex spread">
          <Logo />
          <div className="w-flex">
            <a className="w-button" href="/studio">
              Мой сайт
            </a>
            <Exit workspace={w.teacher} />
          </div>
        </header>
        <div className="a-heading">
          <div>
            <h1>Аккаунт</h1>
            <p>{w.email}</p>
          </div>
          <button className="w-button quiet" onClick={() => toggle(true)}>
            <LockKeyhole />
            Сменить пароль
          </button>
        </div>
        <div className="a-current">
          <div>
            <h2>
              {w.active || !w.pilot
                ? plans[plan].title
                : w.paidUntil
                  ? "Срок публикации истёк"
                  : "Бесплатный макет"}
            </h2>
            <p>
              {request
                ? "На рассмотрении переход на «" + plans[request].title + "»"
                : w.pilot
                  ? w.active && w.paidUntil
                    ? "Тестовая подписка до " +
                      planDate(w.paidUntil, w.zone) +
                      ". Автопродления нет."
                    : "Редакторы сайта и приложения доступны. Оплата понадобится при публикации."
                  : "Онлайн-оплата отключена. Смена тарифа по заявке."}
            </p>
          </div>
          <div className="w-flex wrap">
            {w.slug && (
              <a
                className="w-button"
                href={"/t/" + w.slug}
                target="_blank"
                rel="noreferrer"
              >
                Открыть сайт <ArrowUpRight />
              </a>
            )}
            {!w.active && w.pilot && (
              <a href="/studio?tab=publish" className="w-button bright">
                К публикации <ChevronRight />
              </a>
            )}
            {w.active && plan === "full" && (
              <a href="/studio?tab=app" className="w-button">
                Приложение
              </a>
            )}
            {(w.active || !w.pilot) && entitled(plan, "crm") && (
              <a className="w-button bright" href="/cabinet/crm">
                В CRM <ChevronRight />
              </a>
            )}
          </div>
        </div>
        <div className="a-plans" id="plans">
          <h2>Тарифы</h2>
          {note && (
            <p role="status" className="w-note">
              {note}
            </p>
          )}
          <Pricing
            active={w.active || !w.pilot ? plan : undefined}
            period={period}
            setPeriod={setPeriod}
            pilot={w.pilot}
            requested={request}
            busy={busy}
            choose={(p) => {
              if (w.pilot && !w.active) {
                location.assign(
                  "/studio?tab=publish&plan=" + p + "&term=" + period,
                );
                return;
              }
              warn("");
              choose(p);
            }}
          />
        </div>
        {w.orders.length > 0 && (
          <section className="w-card w-stack">
            <h2>Тестовые оплаты</h2>
            {w.orders.map((order) => (
              <div className="w-flex spread wrap" key={order.created}>
                <span>
                  {plans[order.plan].title} ·{" "}
                  {order.period === "year" ? "Год" : "Месяц"}
                  <small className="w-hint">
                    {" "}
                    · {planDate(order.created, w.zone)}
                  </small>
                </span>
                <b>{rub(order.amountMinor / 100)}</b>
              </div>
            ))}
            <p className="w-hint">Настоящих списаний нет.</p>
          </section>
        )}
        {target && w.pilot && w.active && (
          <Sheet title="Тестовая оплата" close={close}>
            <Checkout
              plan={target}
              current={plan}
              period={period}
              busy={busy}
              error={error}
              submit={pay}
              back={close}
            />
          </Sheet>
        )}
        {target && !w.pilot && (
          <Sheet
            title={target === plan ? "Отменить заявку?" : "Оставить заявку?"}
            close={close}
          >
            {target !== plan && (
              <p>
                Тариф «{plans[target].title}» стоит {rub(plans[target].monthly)}{" "}
                в месяц. До подтверждения продолжит действовать текущий тариф.{" "}
                Деньги не спишутся.
              </p>
            )}
            {target !== plan && plan === "full" && (
              <p>
                После перехода отключатся кабинеты родителей, приложение и бот.
                Для повторного доступа родителям понадобятся новые приглашения.
              </p>
            )}
            {target !== plan && target === "site" && (
              <p>
                Календарь, приём заявок, CRM и кабинеты учеников отключатся.
                Записи и ученики сохранятся. Укажите на сайте телефон, почту или
                мессенджер.
              </p>
            )}
            <Alert error={error} />
            <button
              className="w-button bright"
              disabled={busy}
              onClick={confirm}
            >
              {target === plan ? "Отменить заявку" : "Подать заявку"}
            </button>
          </Sheet>
        )}
        {change && (
          <Sheet title="Сменить пароль" close={close}>
            <form className="w-stack" onSubmit={password}>
              <input
                autoComplete="username"
                type="email"
                hidden
                value={w.email}
                readOnly
              />
              <Pass title="Текущий пароль" name="current" />
              <Pass newPass title="Новый пароль" />
              <p className="w-hint">
                После смены пароля остальные устройства выйдут из аккаунта.
              </p>
              <Alert error={error} />
              <button className="w-button bright" disabled={busy}>
                Сохранить пароль
              </button>
            </form>
          </Sheet>
        )}
        <Documents />
      </div>
    </main>
  );
}
