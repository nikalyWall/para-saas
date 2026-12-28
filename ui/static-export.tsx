"use client";
import { zipSync, strToU8, type Zippable } from "fflate";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { TeacherSite } from "./TeacherSite";
import { pageMeta, visibleSite, type Site } from "../lib/site";

async function file(path: string) {
  const res = await fetch(path, {
    mode: "same-origin",
    redirect: "error",
    cache: "no-store",
  });
  if (!res.ok)
    throw new Error(
      "Не удалось скачать ресурс сайта. Проверьте подключение и фотографии.",
    );
  return new Uint8Array(await res.arrayBuffer());
}

export async function staticSite(source: Site) {
  const s = visibleSite({ ...source, booking: false, inquiry: false });
  const files: Zippable = {};
  const media = new Map<string, string>();
  for (const page of [undefined, ...(s.pages || [])]) {
    const { title, description } = pageMeta(s, page);
    const doc = document.implementation.createHTMLDocument(title);
    doc.documentElement.lang = "ru";
    const charset = doc.createElement("meta");
    charset.setAttribute("charset", "utf-8");
    doc.head.prepend(charset);
    for (const [name, content] of [
      ["viewport", "width=device-width, initial-scale=1"],
      ["description", description],
    ]) {
      const meta = doc.createElement("meta");
      meta.name = name;
      meta.content = content;
      doc.head.append(meta);
    }
    const link = doc.createElement("link");
    link.rel = "stylesheet";
    link.href = "./site.css";
    doc.head.append(link);
    const main = doc.createElement("main");
    doc.body.append(main);
    const root = createRoot(main);
    try {
      flushSync(() =>
        root.render(<TeacherSite mode="static" site={s} pageId={page?.id} />),
      );
      if (!main.querySelector(".teacher-page h1"))
        throw new Error("Не удалось собрать страницу");
      for (const img of Array.from(main.querySelectorAll("img"))) {
        const src = img.getAttribute("src") || "";
        const ext = src.startsWith("/picture/")
          ? "webp"
          : src.split(".").at(-1);
        if (
          !src.startsWith("/") ||
          src.startsWith("//") ||
          !["svg", "png", "webp"].includes(ext || "")
        )
          throw new Error("Проверьте изображения на странице");
        if (!media.has(src))
          media.set(src, "media/art-" + media.size + "." + ext);
        img.setAttribute("src", "./" + media.get(src));
      }
      files[page ? "page-" + page.slug + ".html" : "index.html"] = strToU8(
        "<!doctype html>\n" + doc.documentElement.outerHTML,
      );
    } finally {
      root.unmount();
    }
  }
  files["site.css"] = await file("/export.css");
  files["licenses.txt"] = await file("/licenses.txt");
  for (const name of ["cyrillic", "latin", "latin-ext"]) {
    const path = "manrope-" + name + "-wght-normal.woff2";
    files[path] = [await file("/" + path), { level: 0 }];
  }
  for (const [path, name] of media)
    files[name] = [await file(path), { level: 0 }];
  return new Blob([new Uint8Array(zipSync(files, { level: 6 }))], {
    type: "application/zip",
  });
}
