import { build } from "esbuild";
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { packages } = require("../package-lock.json");

mkdirSync(".generated", { recursive: true });
await build({
  entryPoints: ["scripts/edge-handler.mjs"],
  outfile: ".generated/para-saas.mjs",
  bundle: true,
  format: "esm",
  platform: "neutral",
  target: "es2022",
  external: ["node:*", "npm:*"],
  alias: Object.fromEntries(
    ["pg", "luxon"].map((name) => [
      name,
      "npm:" + name + "@" + packages["node_modules/" + name].version,
    ]),
  ),
  // Only expose the Supabase-provided DB connection inside this worker.
  define: { "process.env": "edgeEnv" },
  banner: {
    js: 'import { Buffer } from "node:buffer";\nconst edgeEnv = { PARA_DEMO_WORKER: "1", SUPABASE_DB_URL: Deno.env.get("SUPABASE_DB_URL") };',
  },
});
