import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { buildSync } from "esbuild";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { OfflinePage } from "../ui/kitten/OfflinePage";

// Bake the React view into the worker so offline navigation never caches a CRM page.
const styles = ["kitten", "offline"]
  .map((name) => readFileSync(`ui/kitten/${name}.css`, "utf8"))
  .join("\n");
const html =
  "<!doctype html>" +
  renderToStaticMarkup(createElement(OfflinePage, { styles }));
mkdirSync(".generated", { recursive: true });
writeFileSync(".generated/offline.html", html);

// Only downloads containing an exercise get this self-contained bundle.
const notices = ["react", "react-dom", "scheduler", "lucide-react"]
  .map(
    (name) =>
      name + "\n" + readFileSync("node_modules/" + name + "/LICENSE", "utf8"),
  )
  .join("\n");
buildSync({
  entryPoints: ["ui/standalone.tsx"],
  outfile: ".generated/activities.js",
  bundle: true,
  platform: "browser",
  target: "es2020",
  format: "iife",
  minify: true,
  jsx: "automatic",
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  legalComments: "none",
  footer: { js: "/*!\n" + notices.replaceAll("*/", "* /") + "\n*/" },
});
