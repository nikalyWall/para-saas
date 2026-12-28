import { cookies } from "next/headers";
import { ownerCookie, familyCookie } from "./account";
import { invoke } from "./invoke";

export async function installedApp(role: string) {
  if (role !== "crm" && role !== "learn") return null;
  const raw = (await cookies()).get(
    role === "crm" ? ownerCookie : familyCookie,
  )?.value;
  return raw ? invoke("app", { role, raw }) : null;
}
export async function canInstall(role: string) {
  return !!(await installedApp(role));
}
