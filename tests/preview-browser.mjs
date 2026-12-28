import { chromium, webkit } from "playwright";

// Use the installed Chrome by default. WebKit is an optional second pass.
export function previewBrowser() {
  if (process.env.PARA_QA_BROWSER === "webkit") return webkit.launch();
  return chromium.launch({ channel: "chrome", args: ["--mute-audio"] });
}
