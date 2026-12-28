"use client";
import { useEffect, useState, type FormEvent } from "react";
import GlassButton from "@/components/liquid-glass/glass-button";
import { firstDraft, type Subject } from "../lib/site-start";
import { lessonTemplates, type LessonTemplate } from "../lib/site-presets";
import { Alert, Field, Logo, Pass, useFormReady } from "./Basics";
import { type Plan } from "../lib/plans";
import type { Site } from "../lib/site";
import { post, message } from "../lib/client";
import { Agreements, DocLink } from "./Documents";
import { legalEdition } from "../lib/legal";
import { readGuest, forgetGuest } from "./guest";

type FormProps = {
  plan: Plan;
  subject?: Subject;
  preset?: LessonTemplate;

  pilot: boolean;
  draft?: Site;

  busy: boolean;
  setBusy: (v: boolean) => void;
  complete: () => Promise<void> | void;
};

export function RegistrationForm({
  plan,
  subject,
  preset,

  pilot,
  draft,

  busy,
  setBusy,
  complete,
}: FormProps) {
  const [error, warn] = useState("");
  const ready = useFormReady();
  const [include, keep] = useState(true);
  const useSite = !!draft && include;

  async function register(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const name = String(data.name).trim();
    if (name.length < 2) {
      warn("Укажите имя из двух или более букв.");
      return;
    }
    warn("");
    setBusy(true);
    try {
      await post("register", {
        name,
        email: data.email,
        password: data.password,
        terms: data.terms === "on",
        processing: data.processing === "on",
        edition: legalEdition,
        plan,
        draft: useSite ? { ...draft, name } : firstDraft(name, subject, preset),
      });
      if (useSite) forgetGuest();
      await complete();
    } catch (e) {
      warn(message(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="w-stack" method="post" onSubmit={register}>
      {draft && (
        <label className="w-check">
          <input
            type="checkbox"
            checked={include}
            onChange={(e) => keep(e.target.checked)}
            disabled={busy}
          />
          <span>
            Продолжить черновик из этой вкладки
            {draft.blocks[0].title ? " «" + draft.blocks[0].title + "»" : ""}
          </span>
        </label>
      )}
      <Field
        title="Ваше имя"
        name="name"
        defaultValue={draft?.name}
        required
        autoComplete="name"
        minLength={2}
        maxLength={65}
      />
      <Field
        title="Электронная почта"
        name="email"
        type="email"
        autoComplete="email"
        required
        maxLength={250}
      />
      <Pass newPass />
      <p className="w-hint">
        {pilot
          ? "Тестовый режим. Укажите вымышленное имя, почту и отдельный пароль."
          : "При регистрации платить не нужно."}
        <br />
        <DocLink id="privacy">Политика обработки данных</DocLink>
      </p>
      <Agreements />
      <Alert error={error} />
      <GlassButton
        type="submit"
        material="tinted"
        className="w-button bright para-main-action"
        disabled={busy || !ready}
      >
        {busy ? "Создаём аккаунт…" : "Зарегистрироваться"}
      </GlassButton>
      <a className="w-link" href="/login">
        Уже есть аккаунт? Войти
      </a>
    </form>
  );
}

export function Register({
  annual,
  initial,
  subject,
  preset,
  pilot,
}: {
  annual: boolean;
  subject?: Subject;
  preset?: LessonTemplate;
  initial: Plan;
  pilot: boolean;
}) {
  const plan = initial;
  const [busy, wait] = useState(false);
  const [draft, load] = useState<Site>();
  useEffect(() => {
    load(readGuest()?.site);
  }, []);
  return (
    <main className="work">
      <div className="w-auth w-register">
        <Logo />
        <section>
          <h1>Создать аккаунт</h1>
          <p>
            Соберите сайт и приложение для своих учеников бесплатно.{" "}
            {pilot
              ? "Тестовая оплата понадобится только для публикации. Карта не нужна."
              : "Выберите тариф перед публикацией."}
          </p>
          {(subject || preset) && !draft && (
            <div className="register-topic">
              Ваш макет · {preset ? lessonTemplates[preset].label : subject}
            </div>
          )}
          <RegistrationForm
            plan={plan}
            subject={subject}
            preset={preset}
            pilot={pilot}
            draft={draft}
            busy={busy}
            setBusy={wait}
            complete={() =>
              location.replace(annual ? "/studio?term=year" : "/studio")
            }
          />
        </section>
        <a className="w-hint" href="/#pricing">
          Посмотреть тарифы
        </a>
      </div>
    </main>
  );
}
