import { type NextRequest } from "next/server";
import { maxDraftBytes } from "../../lib/site";
import { env } from "../../lib/db";
import { json, failure, readJSON, sameSite, setCookie } from "../../lib/http";
import { ownerCookie, familyCookie } from "../../lib/account";
import { invoke } from "../../lib/invoke";

export const runtime = "nodejs";
export async function POST(req: NextRequest) {
  try {
    sameSite(req);
    const { body, cookie } = await invoke("action", {
      x: await readJSON(req, maxDraftBytes + 8192),
      ownerKey: req.cookies.get(ownerCookie)?.value || "",
      familyKey: req.cookies.get(familyCookie)?.value || "",
      ip:
        env.PARA_TRUST_PROXY === "1"
          ? req.headers.get("x-real-ip") || "shared"
          : "shared",
    });
    const response = json(body);
    return cookie
      ? setCookie(response, cookie.name, cookie.value, cookie.minutes)
      : response;
  } catch (e) {
    return failure(e);
  }
}
