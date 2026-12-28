export const plans = {
  site: {
    title: "Сайт",
    monthly: 990,
    intro: "Для знакомства с учениками",
    includes: [
      "Свой адрес и до 12 страниц",
      "13 шаблонов, фотографии и пробные мини-игры",
      "Связь по телефону, почте или в мессенджере",
      "Выгрузка сайта в ZIP",
    ],
  },
  crm: {
    title: "Сайт и CRM",
    monthly: 2990,
    intro: "Для онлайн-уроков и работы с учениками",
    includes: [
      "Всё из тарифа «Сайт»",
      "Выбор занятия и свободного времени",
      "Заявки от учеников и родителей",
      "Расписание и карточки учеников",
      "Кабинет ученика, видеосвязь и общая доска",
      "Домашние задания с проверкой",
      "Материалы и личный учёт оплат",
    ],
  },
  full: {
    title: "Вся Пара",
    monthly: 4990,
    intro: "Для связи с семьёй в своём приложении",
    includes: [
      "Всё из тарифа «Сайт и CRM»",
      "Кабинет родителя и наблюдение за уроком",
      "Семейный чат и дневник",
      "Конструктор приложения для трёх ролей",
      "Telegram-бот и напоминания",
    ],
  },
} as const;
export type Plan = keyof typeof plans;
export const planIds = Object.keys(plans) as Plan[];
export type Feature =
  "editor" | "crm" | "booking" | "lessons" | "portal" | "pwa" | "bot";
export function entitled(plan: Plan, feature: Feature) {
  if (!planIds.includes(plan)) return false;
  if (feature === "editor") return true;
  if (feature === "crm" || feature === "booking" || feature === "lessons")
    return plan !== "site";
  return plan === "full" && ["portal", "pwa", "bot"].includes(feature);
}
export const isPlan = (x: unknown): x is Plan => planIds.includes(x as Plan);
export const rub = (price: number) =>
  new Intl.NumberFormat("ru-RU").format(price) + " ₽";

// Only a confirmed action inside the account can switch a signed-in teacher's plan.
export function planDestination(
  plan: Plan,
  active?: Plan,
  signed = !!active,
  period: Period = "month",
) {
  const params = "plan=" + plan + (period === "year" ? "&term=year" : "");
  if (!signed) return "/register?" + params;
  if (!active) return "/studio?tab=publish&" + params;
  return active === plan ? "/studio" : "/account?" + params + "#plans";
}

export type TestPurchase = {
  plan: Plan;
  key: string;
  period: Period;
  confirmTest: true;
  result: "success" | "declined";
};
export const planDate = (iso: string, timeZone = "Europe/Moscow") =>
  new Date(iso)
    .toLocaleDateString("ru-RU", {
      timeZone,
      day: "numeric",
      month: "long",
      year: "numeric",
    })
    .replace(/\s*г\.$/, "");

export type Period = "month" | "year";
export function offer(plan: Plan, period: Period) {
  const price = plans[plan].monthly;
  const yearly = period === "year";
  return {
    total: price * (yearly ? 10 : 1),
    regular: price * (yearly ? 12 : 1),
    saving: yearly ? price * 2 : 0,
    label: yearly ? "за год" : "за месяц",
    term: yearly ? "на год" : "на месяц",
  };
}
export type Milestone =
  "edited" | "app" | "preview" | "pricing" | "checkout" | "declined";
