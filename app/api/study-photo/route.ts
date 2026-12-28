import type { NextRequest } from "next/server";
import { preparePhoto } from "../../../lib/prepare-photo";
import { invoke } from "../../../lib/invoke";
import { ownerCookie, familyCookie } from "../../../lib/account";
import { sameSite, json, failure } from "../../../lib/http";
export const runtime = "nodejs";
export async function POST(req: NextRequest) {
  try {
    sameSite(req);
    const meta = {
      ownerKey: req.cookies.get(ownerCookie)?.value || "",
      familyKey: req.cookies.get(familyCookie)?.value || "",
      as: req.nextUrl.searchParams.get("as") === "family" ? "family" : "owner",
      workspace: req.headers.get("x-para-workspace") || "",
    };
    await invoke("canStudyUpload", meta);
    return json(
      await invoke("saveStudyPhoto", {
        ...meta,
        data: await preparePhoto(req),
      }),
    );
  } catch (e) {
    return failure(e);
  }
}
