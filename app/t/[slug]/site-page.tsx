import { cache } from "react";
import type { Metadata, Viewport } from "next";
import { notFound, redirect } from "next/navigation";
import { invoke } from "../../../lib/invoke";
import { env } from "../../../lib/db";
import { pagePath, pageMeta, palette } from "../../../lib/site";
import { TeacherSite } from "../../../ui/TeacherSite";

type Context = { params: Promise<{ slug: string; page?: string }> };
const get = cache(async (slug: string, path?: string) => {
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) return null;
  const data = await invoke("site", slug);
  if (!data) return null;
  const page = path
    ? data.site.pages?.find((p) => p.slug === path && p.visible)
    : undefined;
  if (path && !page) return null;
  return { ...data, page };
});

export async function generateMetadata({ params }: Context): Promise<Metadata> {
  const { slug, page } = await params;
  const data = await get(slug, page);
  if (!data) return { title: "Страница не найдена" };
  const { title, description } = pageMeta(data.site, data.page);
  const url = env.SITE_URL + pagePath(data.site, data.page);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, locale: "ru_RU", type: "website" },
  };
}
export async function generateViewport({ params }: Context): Promise<Viewport> {
  const { slug, page } = await params;
  const data = await get(slug, page);
  return {
    width: "device-width",
    initialScale: 1,
    themeColor: data ? palette(data.site).paper : "#09090b",
  };
}
export default async function Teacher({ params }: Context) {
  const { slug, page } = await params;
  const data = await get(slug, page);
  if (!data) notFound();
  if (slug !== data.slug) redirect(pagePath(data.site, data.page));
  return (
    <main>
      <TeacherSite
        site={data.site}
        revision={data.revision}
        pageId={data.page?.id}
        full={data.full}
      />
    </main>
  );
}
