import { invoke } from "../../../lib/invoke";
import { json } from "../../../lib/http";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    await invoke("health", null);
    return json({ service: "para-studio", ok: true });
  } catch {
    return json({ service: "para-studio", ok: false }, 503);
  }
}
