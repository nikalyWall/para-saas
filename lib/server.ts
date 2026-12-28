import { cookies } from "next/headers";
import { ownerCookie, familyCookie } from "./account";
import { invoke } from "./invoke";
export async function currentSpace() {
  const raw = (await cookies()).get(ownerCookie)?.value;
  return raw ? invoke("space", raw) : null;
}
export async function currentFamily() {
  const raw = (await cookies()).get(familyCookie)?.value;
  return raw ? invoke("family", raw) : null;
}
/** Public navigation only needs the plan, never a teacher's draft or contact details. */
export async function currentPlan() {
  const raw = (await cookies()).get(ownerCookie)?.value;
  return raw ? invoke("plan", raw) : null;
}
