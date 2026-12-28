import type { NextRequest } from "next/server";
import { invoke } from "../../../lib/invoke";
import { ownerCookie } from "../../../lib/account";
import { noStore } from "../../../lib/http";
export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id))
    return new Response(null, { status: 404 });
  const raw = req.cookies.get(ownerCookie)?.value || "";
  const bytes = await invoke("picture", { raw, id });
  if (!bytes) return new Response(null, { status: 404, headers: noStore });
  return new Response(new Uint8Array(Buffer.from(bytes, "base64")), {
    headers: { ...noStore, "Content-Type": "image/webp" },
  });
}
