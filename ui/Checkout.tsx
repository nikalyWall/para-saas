"use client";
import GlassButton from "@/components/liquid-glass/glass-button";
import { cost, money } from "../lib/shared";
import { useRef, useState } from "react";
import { Check, FlaskConical, ArrowUpRight } from "lucide-react";
import {
  planIds,
  plans,
  rub,
  type Plan,
  type TestPurchase,
  offer,
  type Period,
} from "../lib/plans";
import { PeriodSwitch } from "./PeriodSwitch";
import { Alert } from "./Basics";

export function PlanChoice({
  selected,
  minimum,
  choose,
  period,
  setPeriod,
  rate,
  minutes,
}: {
  minutes: number;
  rate: number;
  selected: Plan;
  minimum: Plan;
  choose: (p: Plan) => void;
  period: Period;
  setPeriod: (p: Period) => void;
}) {
  const lesson = cost(rate * 100, minutes);
  const perMonth =
    (offer(selected, period).total * 100) / (period === "year" ? 12 : 1);
  const fraction = Math.round((perMonth / lesson) * 10) / 10;
  const unit = new Intl.PluralRules("ru-RU").select(fraction);
  return (
    <div className="ed-section">
      <h3>Тариф для публикации</h3>
      <PeriodSwitch period={period} change={setPeriod} />
      <div className="ed-offers">
        {planIds.map((key) => {
          const disabled = planIds.indexOf(key) < planIds.indexOf(minimum);
          const price = offer(key, period);
          return (
            <button
              type="button"
              key={key}
              aria-pressed={selected === key}
              disabled={disabled}
              onClick={() => choose(key)}
            >
              <span>
                <b>{plans[key].title}</b>
                <b>{rub(price.total)}</b>
              </span>
              <span>
                <small>
                  {key === "site"
                    ? "Сайт и контакты"
                    : key === "crm"
                      ? "Запись, CRM, видеоуроки и задания"
                      : "Всё из CRM, родитель, PWA и бот"}
                </small>
                {key === selected && <Check size={16} />}
              </span>
            </button>
          );
        })}
      </div>
      {period === "year" && (
        <div className="para-saving">
          <del>{rub(offer(selected, period).regular)}</del> Экономия{" "}
          {rub(offer(selected, period).saving)} за год
        </div>
      )}
      {lesson > 0 && perMonth > 0 && (
        <div className="ed-price-lesson">
          <small>
            {period === "year"
              ? "Ежемесячная стоимость при оплате за год"
              : "Стоимость подписки в месяц"}
          </small>
          <b>{money(perMonth)}</b>
          <span>
            Ваш урок длится {minutes} мин и стоит {money(lesson)}.{" "}
            {fraction === 0 ? (
              "Месяц подписки стоит меньше десятой части урока."
            ) : (
              <>
                Это примерно {fraction.toLocaleString("ru-RU")}{" "}
                {unit === "one" ? "урок" : unit === "many" ? "уроков" : "урока"}{" "}
                за месяц подписки.
              </>
            )}
          </span>
        </div>
      )}
      <p className="w-hint">
        {minimum === "full"
          ? "Для приложения с тремя кабинетами нужен тариф «Вся Пара»."
          : minimum === "crm"
            ? "Для приёма заявок с сайта нужен тариф с CRM."
            : "Для связи через контакты достаточно тарифа «Сайт»."}
      </p>
    </div>
  );
}

export function Checkout({
  plan,
  current,
  publish,
  busy,
  error,
  submit,
  back,
  period,
}: {
  period: Period;
  plan: Plan;
  current?: Plan;
  publish?: string;
  busy: boolean;
  error?: string;
  submit: (purchase: TestPurchase) => void;
  back: () => void;
}) {
  const price = offer(plan, period);
  const key = useRef("");
  const [decline, simulate] = useState(false);
  return (
    <div className="w-stack checkout">
      <div className="pay-demo">
        <FlaskConical />
        <span>Проверка без списаний. Карта не нужна.</span>
      </div>
      <div className="pay-bill">
        <small>
          {publish ? "Публикация" : "Смена тарифа"} {price.term}
        </small>
        <h3>{plans[plan].title}</h3>
        {publish && <p>{publish}</p>}
        <ul>
          {plans[plan].includes.map((text) => (
            <li key={text}>
              <Check />
              {text}
            </li>
          ))}
        </ul>
        {price.saving > 0 && (
          <span className="para-saving">
            <del>{rub(price.regular)}</del>Экономия {rub(price.saving)}
          </span>
        )}
        <div>
          <span>Итого {price.label}</span>
          <strong>{rub(price.total)}</strong>
        </div>
      </div>
      <p className="w-hint">
        {current &&
          current !== plan &&
          "Новый тариф заменит действующий сегодня. "}
        Правки и повторная публикация до конца срока включены. Автопродления
        нет.
      </p>
      {current === "full" && plan === "crm" && (
        <p>
          Приложение, бот и родительские приглашения отключатся. Ученики
          сохранят доступ к урокам.
        </p>
      )}
      {current && current !== "site" && plan === "site" && (
        <p>
          Кабинеты и онлайн-запись отключатся. Для повторного доступа
          понадобятся новые приглашения.
        </p>
      )}
      <details>
        <summary>Сценарий проверки</summary>
        <label className="w-check">
          <input
            type="checkbox"
            checked={decline}
            disabled={busy}
            onChange={(e) => simulate(e.target.checked)}
          />
          Имитировать отказ в оплате
        </label>
      </details>
      <Alert error={error || ""} />
      <GlassButton
        material="tinted"
        className="w-button bright para-main-action"
        disabled={busy}
        onClick={() => {
          key.current ||= crypto.randomUUID();
          submit({
            key: key.current,
            plan,
            period,
            confirmTest: true,
            result: decline ? "declined" : "success",
          });
        }}
      >
        {busy
          ? "Проверяем…"
          : publish
            ? "Оплатить и опубликовать"
            : "Оплатить тестово"}
        <ArrowUpRight />
      </GlassButton>
      <button className="w-button quiet" disabled={busy} onClick={back}>
        Вернуться без оплаты
      </button>
    </div>
  );
}
