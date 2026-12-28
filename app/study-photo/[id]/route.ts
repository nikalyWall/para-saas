import type { NextRequest } from "next/server";
import { invoke } from "../../../lib/invoke";
import { ownerCookie, familyCookie } from "../../../lib/account";
import { Problem } from "../../../lib/db";
import { noStore, failure } from "../../../lib/http";
export const runtime = "nodejs";
export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  const hidden = () => new Response(null, { status: 404, headers: noStore });
  try {
    const { id } = await ctx.params;
    const data = await invoke("studyPhoto", {
      id,
      as: req.nextUrl.searchParams.get("as") === "family" ? "family" : "owner",
      ownerKey: req.cookies.get(ownerCookie)?.value || "",
      familyKey: req.cookies.get(familyCookie)?.value || "",
    });
    if (!data) return hidden();
    return new Response(new Uint8Array(Buffer.from(data, "base64")), {
      headers: {
        ...noStore,
        "Content-Type": "image/webp",
        "Cross-Origin-Resource-Policy": "same-origin",
      },
    });
  } catch (e) {
    if (e instanceof Problem && e.code < 500) return hidden();
    return failure(e);
  }
}
