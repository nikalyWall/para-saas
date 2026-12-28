"use client";
import GlassButton from "@/components/liquid-glass/glass-button";
import { Documents } from "./Documents";
import { useState } from "react";
import { post, message } from "../lib/client";
import { Alert, Logo, Pass, Field, useFormReady } from "./Basics";
export function SignIn({ target }: { target: string }) {
  const ready = useFormReady();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <main className="work">
      <div className="w-auth">
        <Logo />
        <section>
          <h1>Вход для преподавателя</h1>
          <form
            method="post"
            onSubmit={async (e) => {
              e.preventDefault();
              setError("");
              setBusy(true);
              try {
                await post(
                  "login",
                  Object.fromEntries(new FormData(e.currentTarget)),
                );
                location.replace(target);
              } catch (e) {
                setError(message(e));
                setBusy(false);
              }
            }}
          >
            <Field
              type="email"
              title="Электронная почта"
              autoComplete="email"
              required
              name="email"
              maxLength={250}
            />
            <Pass />
            <Alert error={error} />
            <GlassButton
              type="submit"
              className="w-button bright para-main-action"
              material="tinted"
              disabled={busy || !ready}
            >
              {busy ? "Входим…" : "Войти"}
            </GlassButton>
          </form>
          <a
            className="w-link"
            href={target.startsWith("/register?") ? target : "/register"}
          >
            Создать аккаунт
          </a>
        </section>
        <a className="w-hint" href="/cabinet/learn">
          Я ученик или родитель
        </a>
        <Documents />
      </div>
    </main>
  );
}
