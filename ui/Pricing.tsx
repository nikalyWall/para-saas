"use client";
import "./pricing.css";
import GlassButton from "@/components/liquid-glass/glass-button";
import { useState } from "react";
import { PeriodSwitch } from "./PeriodSwitch";
import { Check, ArrowUpRight } from "lucide-react";
import {
  plans,
  planIds,
  rub,
  planDestination,
  type Plan,
  type Period,
  offer,
} from "../lib/plans";
type Props = {
  signed?: boolean;
  pilot?: boolean;
  active?: Plan;
  requested?: Plan | null;
  choose?: (p: Plan) => void;
  busy?: boolean;
  period?: Period;
  setPeriod?: (p: Period) => void;
};
export function Pricing({
  signed,
  pilot,
  active,
  requested,
  choose,
  busy,
  period: external,
  setPeriod,
}: Props) {
  const [chosen, set] = useState<Period>("month");
  const period = external || chosen;
  return (
    <section className="p-pricing" id="pricing">
      {!choose && (
        <div className="p-price-title">
          <h2>Тарифы для преподавателя</h2>
          <p>
            {pilot
              ? "Регистрация и оба редактора бесплатны. Тестовая оплата — при публикации."
              : "Сначала создайте макет бесплатно. Для публикации понадобится тариф."}
          </p>
          {!signed && (
            <a className="p-try" href="/register">
              Создать макет бесплатно <ArrowUpRight size={17} />
            </a>
          )}
        </div>
      )}
      <PeriodSwitch period={period} change={setPeriod || set} />
      <div className="p-prices">
        {planIds.map((plan) => {
          const t = plans[plan],
            price = offer(plan, period);
          return (
            <article key={plan} data-plan={plan} data-current={plan === active}>
              <div>
                <h3>{t.title}</h3>
                <p>{t.intro}</p>
              </div>
              <div className="p-rate">
                {rub(price.total)}{" "}
                <span>/ {period === "year" ? "год" : "месяц"}</span>
                {period === "month" && (
                  <div className="para-year-hint">
                    За год на {rub(offer(plan, "year").saving)} дешевле
                  </div>
                )}
                {price.saving > 0 && (
                  <div className="para-saving">
                    <del>{rub(price.regular)}</del>Экономия {rub(price.saving)}
                  </div>
                )}
              </div>
              <ul>
                {t.includes.map((item) => (
                  <li key={item}>
                    <Check />
                    {item}
                  </li>
                ))}
              </ul>
              {choose ? (
                <GlassButton
                  material="tinted"
                  className="p-choose"
                  disabled={
                    busy ||
                    plan === requested ||
                    (plan === active && !requested)
                  }
                  onClick={() => choose(plan)}
                >
                  {plan === requested
                    ? "Заявка отправлена"
                    : plan === active
                      ? requested
                        ? "Отменить заявку"
                        : "Ваш тариф"
                      : pilot
                        ? active
                          ? "Сменить тариф"
                          : "К публикации"
                        : "Подать заявку"}
                </GlassButton>
              ) : (
                <GlassButton asChild material="tinted">
                  <a
                    href={planDestination(plan, active, signed, period)}
                    className="p-choose"
                  >
                    {signed
                      ? !active
                        ? "К публикации"
                        : plan === active
                          ? "Мой сайт"
                          : "Сменить тариф"
                      : "Начать бесплатно"}{" "}
                    <ArrowUpRight />
                  </a>
                </GlassButton>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
