"use client";
import { useRef, useState } from "react";
import { Download, FileArchive, Upload } from "lucide-react";
import {
  type Site,
  maxDraftBytes,
  publicationIssues,
  sitePictures,
} from "../lib/site";
import { readSite } from "../lib/site-schema";
import { message } from "../lib/client";
import { Alert } from "./Basics";
import { readGuest } from "./guest";

function download(name: string, data: Blob) {
  const href = URL.createObjectURL(data);
  const a = document.createElement("a");
  a.download = name;
  a.href = href;
  a.click();
  setTimeout(() => URL.revokeObjectURL(href), 30000);
}
export function SiteFiles({
  site,
  pictures,
  replace,
  loading,
  busy,
  active,
}: {
  site: Site;
  pictures: string[];
  replace: (s: Site) => void;
  loading: (busy: boolean) => void;
  busy: boolean;
  active: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [candidate, choose] = useState<Site | null>(null);
  const [guest] = useState(() => readGuest()?.site);
  const [error, warn] = useState("");
  const name = /^[a-z0-9-]+$/.test(site.slug) ? site.slug : "para";
  const issue = publicationIssues(
    { ...site, slug: "export", booking: false, inquiry: false, app: undefined },
    "site",
  )[0];
  async function exportSite() {
    loading(true);
    warn("");
    try {
      const { staticSite } = await import("./static-export");
      download(name + ".zip", await staticSite(site));
    } catch (e) {
      warn(message(e));
    } finally {
      loading(false);
    }
  }
  async function read(file: File) {
    choose(null);
    warn("");
    try {
      if (file.size > maxDraftBytes * 2)
        throw new Error("Слишком большой файл черновика");
      const draft = readSite(JSON.parse(await file.text()));
      if (sitePictures(draft).some((pic) => !pictures.includes(pic)))
        throw new Error(
          "В этой копии есть фото другого аккаунта. Откройте её в аккаунте, где загружены снимки.",
        );
      choose(draft);
    } catch (e) {
      warn(
        e instanceof SyntaxError
          ? "Выберите JSON-файл черновика из «Пары»"
          : message(e),
      );
    }
  }
  return (
    <div className="w-stack">
      <Alert error={error} />
      <h3>Сайт для другого хостинга</h3>
      <p className="w-hint">
        В ZIP войдут видимые страницы черновика, фотографии и шрифты. Распакуйте
        архив и откройте index.html. Запись в этой копии идёт через контакты
        репетитора. Календарь, приём заявок и кабинеты работают только в «Паре».
      </p>
      {!active && (
        <p className="w-hint">
          Выгрузка готового сайта доступна на оплаченном тестовом тарифе. Копию
          черновика можно скачать сейчас.
        </p>
      )}
      {active && issue && (
        <p className="w-hint">Для выгрузки исправьте ошибку. {issue.message}</p>
      )}
      <button
        className="w-button bright"
        type="button"
        disabled={busy || !!issue || !active}
        onClick={exportSite}
      >
        <FileArchive />
        {busy ? "Собираем архив…" : "Скачать сайт в ZIP"}
      </button>
      <div className="ed-faq w-stack">
        <h3>Копия черновика</h3>
        <p className="w-hint">
          JSON содержит настройки, контакты и все страницы, включая скрытые.
          Загруженные фото остаются в вашем аккаунте.
        </p>
        <button
          type="button"
          className="w-button"
          disabled={busy}
          onClick={() =>
            download(
              name + ".json",
              new Blob([JSON.stringify(site)], { type: "application/json" }),
            )
          }
        >
          <Download />
          Скачать черновик
        </button>
        <input
          type="file"
          hidden
          ref={input}
          accept=".json,application/json"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) read(file);
          }}
        />
        <button
          className="w-button"
          type="button"
          disabled={busy}
          onClick={() => input.current?.click()}
        >
          <Upload />
          Выбрать файл черновика
        </button>
        {guest && sitePictures(guest).length === 0 && (
          <button
            type="button"
            className="w-button"
            disabled={busy}
            onClick={() => {
              warn("");
              choose(guest);
            }}
          >
            Взять гостевой черновик из этой вкладки
          </button>
        )}
        {candidate && (
          <div className="ed-issue">
            <p>
              «{candidate.blocks[0].title || "Без названия"}» · страниц{" "}
              {1 + (candidate.pages?.length || 0)}. Текущий черновик будет
              заменён. Отменить замену можно стрелкой в редакторе.
            </p>
            <button
              type="button"
              className="w-button bright"
              disabled={busy}
              onClick={() => replace(candidate)}
            >
              Заменить черновик
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
