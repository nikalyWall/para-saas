import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { currentSpace } from "../../lib/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const headers = { "Cache-Control": "private, no-store" };
  if (!(await currentSpace())?.active)
    return new Response(null, { status: 402, headers });
  const content = await readFile(
    join(process.cwd(), ".generated/activities.js"),
    "utf8",
  );
  return new Response(content, {
    headers: { ...headers, "Content-Type": "text/javascript; charset=utf-8" },
  });
}
