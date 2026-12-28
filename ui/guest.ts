import { isPlan, type Plan } from "../lib/plans";
import { readSite } from "../lib/site-schema";
import type { Site } from "../lib/site";

export const guestKey = "para-studio-guest-v1";
type Snapshot = { site: Site; plan: Plan };

export function readGuest(): Snapshot | null {
  try {
    const old = JSON.parse(sessionStorage.getItem(guestKey) || "null");
    if (isPlan(old?.plan)) return { plan: old.plan, site: readSite(old.site) };
  } catch {
    // Private browsing may block storage. The teacher can still sign up.
  }
  return null;
}
export function forgetGuest() {
  try {
    sessionStorage.removeItem(guestKey);
  } catch {}
}
