import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { currentSpace } from "../../lib/server";
export const dynamic = "force-dynamic";

// Static sites use the same local fonts, responsive rules and illustrations as /t.
export async function GET() {
  if (!(await currentSpace())?.active)
    return new Response(null, {
      status: 402,
      headers: { "Cache-Control": "private, no-store" },
    });
  const files = [
    "public/fonts.css",
    "app/base.css",
    "ui/kitten/kitten.css",
    "ui/teacher-site.css",
    "ui/teacher-series.css",
    "ui/games.css",
  ];
  const css = await Promise.all(
    files.map((name) => readFile(join(process.cwd(), name), "utf8")),
  );
  return new Response(
    css.join("\n").replaceAll("url(/manrope-", "url(./manrope-"),
    {
      headers: {
        "Content-Type": "text/css; charset=utf-8",
        "Cache-Control": "private, no-store",
      },
    },
  );
}
