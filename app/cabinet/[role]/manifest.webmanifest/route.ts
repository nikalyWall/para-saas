import { installedApp } from "../../../../lib/pwa";
import {
  appColor,
  appPath,
  appUrl,
  iconPath,
  roleNames,
} from "../../../../lib/app-design";
import { noStore } from "../../../../lib/http";
export const dynamic = "force-dynamic";
export async function GET(
  _: Request,
  ctx: { params: Promise<{ role: string }> },
) {
  const { role } = await ctx.params;
  const app = await installedApp(role);
  if (!app) return new Response(null, { status: 404, headers: noStore });
  const path = appPath(app.role);
  return Response.json(
    {
      id: appUrl(app),
      name: app.name + " · " + roleNames[app.role],
      short_name: app.shortName,
      description: app.screen.heading,
      lang: "ru",
      start_url: appUrl(app),
      scope: path,
      display: "standalone",
      theme_color: app.color,
      background_color: appColor(app.theme),
      icons: [192, 512].map((size) => ({
        src: iconPath(app, size),
        type: "image/png",
        sizes: size + "x" + size,
        purpose: "any maskable",
      })),
      shortcuts: app.screen.sections.slice(0, 4).map((s) => ({
        name: s.label,
        url: path + "?fromApp=" + app.id + "-" + app.role + "#" + s.id,
      })),
    },
    {
      headers: {
        ...noStore,
        "Content-Type": "application/manifest+json; charset=utf-8",
      },
    },
  );
}
