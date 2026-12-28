"use client";
import { useState } from "react";
import { ArrowLeft, ArrowUpRight, Gamepad2 } from "lucide-react";
import { homeId, type Site } from "../lib/site";
import { lessonTemplates, type LessonTemplate } from "../lib/site-presets";
import { TeacherSite } from "./TeacherSite";
import "./template-gallery.css";

export function ExampleDemo({
  preset,
  site,
}: {
  preset: LessonTemplate;
  site: Site;
}) {
  const [page, go] = useState(homeId);
  const select = "/register?sample=" + preset;
  const showTrial = () => {
    go(homeId);
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLElement>('.tt-demo [data-kind="game"]')
        ?.scrollIntoView({
          block: "start",
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
        }),
    );
  };
  return (
    <main className="tt-demo">
      <div className="tt-toolbar">
        <a href="/examples" aria-label="Все шаблоны">
          <ArrowLeft />
          <span>Все шаблоны</span>
        </a>
        <span className="tt-current">
          Пример сайта · {lessonTemplates[preset].label}
        </span>
        <button type="button" onClick={showTrial}>
          <Gamepad2 />К игре
        </button>
        <a href={select} className="tt-start">
          Создать такой сайт <ArrowUpRight />
        </a>
      </div>
      <TeacherSite
        key={page}
        site={site}
        pageId={page}
        mode="preview"
        sampleContact={
          <div className="tt-contact">
            <p>
              Это пример сайта. Здесь можно разместить свои контакты или форму
              записи.
            </p>
            <a className="t-primary" href={select}>
              Выбрать шаблон <ArrowUpRight />
            </a>
          </div>
        }
        onNavigate={(id) => {
          go(id);
          window.scrollTo({ top: 0, behavior: "instant" });
        }}
      />
    </main>
  );
}
