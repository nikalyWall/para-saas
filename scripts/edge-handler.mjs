// Deployed only as the Supabase Edge Function "para-saas". No API key in
// the browser. This function verifies Vercel's own (non-Supabase) JWT.
import { createRemoteJWKSet, jwtVerify } from "npm:jose@6.3.1";
import { demo } from "../lib/demo.ts";
import { operations, perform } from "../lib/service.ts";
import { Problem } from "../lib/db.ts";

const issuer = "https://oidc.vercel.com/" + demo.team;
const keys = createRemoteJWKSet(new URL(issuer + "/.well-known/jwks"));
const reply = (status, body) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
async function trusted(req) {
  const auth = req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return false;
  try {
    const { payload } = await jwtVerify(auth.slice(7), keys, {
      algorithms: ["RS256"],
      issuer,
      audience: "https://vercel.com/" + demo.team,
      subject:
        "owner:" +
        demo.team +
        ":project:" +
        demo.name +
        ":environment:production",
      requiredClaims: ["iat", "exp", "deployment_id"],
      clockTolerance: 5,
    });
    return (
      payload.environment === "production" &&
      payload.owner_id === demo.teamId &&
      payload.project_id === demo.projectId &&
      payload.project === demo.name
    );
  } catch (error) {
    console.error("Identity verification", error.code || error.name);
    return false;
  }
}
Deno.serve(async (req) => {
  if (req.method !== "POST" || !(await trusted(req)))
    return reply(401, { ok: false });
  try {
    if (Number(req.headers.get("content-length")) > 2300000)
      return reply(413, { ok: false });
    const { name, input } = await req.json();
    if (typeof name !== "string" || !Object.hasOwn(operations, name))
      return reply(400, { ok: false });
    const result = await perform(name, input);
    return reply(200, { result });
  } catch (error) {
    if (error instanceof Problem)
      return reply(error.code, { problem: error.message });
    // Neither the request body, identity token, connection string nor SQL values belong in logs.
    console.error("Demo operation", error.name, error.code || "unexpected");
    return reply(500, { ok: false });
  }
});
