import { getVercelOidcToken } from "@vercel/oidc";
import { demo } from "./demo";
import { hostedDemo, Problem } from "./db";
import { perform, type Input, type Operation, type Output } from "./service";

export async function invoke<K extends Operation>(
  name: K,
  input: Input<K>,
): Promise<Output<K>> {
  if (!hostedDemo) return perform(name, input);
  // Fixed HTTPS endpoint only. Never accept a bearer token or target from
  // client input. Only the server receives the signed workload identity.
  const token = await getVercelOidcToken();
  const response = await fetch(demo.endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify({ name, input }),
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  const data = await response.json().catch(() => null);
  if (response.ok && data && Object.hasOwn(data, "result")) return data.result;
  if (
    response.status >= 400 &&
    response.status < 500 &&
    typeof data?.problem === "string"
  )
    throw new Problem(data.problem, response.status);
  console.error("Demo service unavailable", name, response.status);
  throw new Problem(
    "Демо временно недоступно. Повторите действие чуть позже.",
    503,
  );
}
