import { preparePhoto } from "../../../lib/prepare-photo";
import { type NextRequest } from "next/server";
import { invoke } from "../../../lib/invoke";
import { ownerCookie } from "../../../lib/account";
import { sameSite, json, failure } from "../../../lib/http";
export const runtime = "nodejs";
export async function POST(req: NextRequest) {
  try {
    sameSite(req);
    const raw = req.cookies.get(ownerCookie)?.value || "";
    await invoke("canUpload", raw);
    return json(
      await invoke("storePortrait", { raw, data: await preparePhoto(req) }),
    );
  } catch (e) {
    return failure(e);
  }
}
