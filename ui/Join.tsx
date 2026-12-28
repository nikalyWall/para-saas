"use client";
import GlassButton from "@/components/liquid-glass/glass-button";
import { Documents } from "./Documents";
import { useState, useEffect } from "react";
import { Logo, Alert } from "./Basics";
import { post, message } from "../lib/client";
export function Join() {
  const [token, set] = useState(""),
    [busy, wait] = useState(false),
    [error, warn] = useState("");
  useEffect(() => {
    set(location.hash.slice(1));
  }, []);
  async function enter() {
    wait(true);
    try {
      await post("exchange", { token });
      history.replaceState(null, "", "/join");
      location.replace("/cabinet/learn");
    } catch (e) {
      warn(message(e));
      wait(false);
    }
  }
  return (
    <main className="work">
      <div className="w-auth">
        <Logo />
        <section>
          <h1>Кабинет семьи</h1>
          {token ? (
            <>
              <p>
                Приглашение от преподавателя откроет расписание, задания и общий
                чат. Ссылка одноразовая. Откройте её на устройстве, с которого
                будете заниматься.
              </p>
              <GlassButton
                material="tinted"
                className="w-button bright para-main-action"
                onClick={enter}
                disabled={busy}
              >
                {busy ? "Открываем…" : "Принять приглашение"}
              </GlassButton>
            </>
          ) : (
            <>
              <p>
                Попросите преподавателя прислать личную ссылку для ученика или
                родителя. Если уже вошли на этом устройстве, откройте дневник.
              </p>
              <GlassButton material="tinted" asChild>
                <a
                  className="w-button bright para-main-action"
                  href="/cabinet/learn"
                >
                  Открыть дневник
                </a>
              </GlassButton>
            </>
          )}
          <Alert error={error} />
        </section>
        <a href="/login" className="w-link">
          Вход для преподавателя
        </a>
        <Documents />
      </div>
    </main>
  );
}
