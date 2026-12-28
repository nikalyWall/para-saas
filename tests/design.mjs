import { readdirSync } from "node:fs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { base } from "./api-helper.mjs";
import sharp from "sharp";

const browser = await chromium.launch({ channel: "chrome", headless: true });
const options = (width, height) => ({
  baseURL: base,
  viewport: { width, height },
  hasTouch: width < 768,
  isMobile: width < 768,
  locale: "ru-RU",
  deviceScaleFactor: 1,
  reducedMotion: "reduce",
  serviceWorkers: "block",
});
async function settle(page) {
  await page.locator(".para-hero h1").waitFor();
  await page.evaluate(async () => {
    await document.fonts.ready;
    // Decode both family illustrations for the geometry comparison.
    // Browser scheduling of lazy images below the fold depends on the connection.
    await Promise.all(
      [...document.images].map((img) => {
        if (img.loading === "lazy") img.loading = "eager";
        return img.decode();
      }),
    );
  });
}
async function geometry(page) {
  return page.evaluate(() =>
    [
      "#teacher",
      "#teacher-title",
      ".para-desk",
      "#lesson",
      "#family",
      "#styles",
    ].map((sel) => {
      const { top, left, width, height } = document
        .querySelector(sel)
        .getBoundingClientRect();
      return [sel, ...[top, left, width, height].map(Math.round)];
    }),
  );
}
async function compare(width, height) {
  const before = await browser.newPage(options(width, height));
  const page = await browser.newPage(options(width, height));
  for (const file of readdirSync("tests/fixtures/promo").filter(
    (name) => !name.startsWith("."),
  )) {
    await before.route(
      (url) => url.origin === base && url.pathname === "/" + file,
      (route) => route.fulfill({ path: "tests/fixtures/promo/" + file }),
    );
  }
  try {
    await Promise.all([before.goto("/index.html"), page.goto("/")]);
    await Promise.all([before, page].map(settle));
    const old = await geometry(before),
      now = await geometry(page);
    // The glass landing has its own verified full-viewport reference. The
    // earlier promo is retained separately to check the original media layout.
    await page.waitForTimeout(500);
    const png = await page.screenshot({
      path: ".local/landing-" + width + ".png",
      animations: "disabled",
    });
    const [a, b] = await Promise.all(
      ["tests/fixtures/liquid/landing-" + width + ".png", png].map((source) =>
        sharp(source).removeAlpha().raw().toBuffer(),
      ),
    );
    assert.equal(a.length, b.length);
    let changed = 0;
    for (let i = 0; i < a.length; i += 3)
      if (
        Math.abs(a[i] - b[i]) +
          Math.abs(a[i + 1] - b[i + 1]) +
          Math.abs(a[i + 2] - b[i + 2]) >
        9
      )
        changed++;
    const delta = changed / (a.length / 3);
    console.log(
      width,
      "Отличие от эталона Liquid Glass",
      (delta * 100).toFixed(3) + "%",
    );
    await page
      .locator("header")
      .getByRole("link", { name: "Создать сайт", exact: true })
      .click();
    await page.waitForURL("**/register");
    assert.equal(await page.getByLabel("Тариф", { exact: true }).count(), 0);
    await page.goto("/#pricing");
    await page.waitForFunction(
      () => {
        const top = document
          .getElementById("pricing")
          .getBoundingClientRect().top;
        return top >= 54 && top < innerHeight / 3;
      },
      null,
      { timeout: 3500 },
    );
    await page.screenshot({ path: ".local/plans-" + width + ".png" });
    await page.locator(".p-prices article").nth(2).getByRole("link").click();
    await page.waitForURL("**/register?plan=full");
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: ".local/signup-" + width + ".png",
      fullPage: true,
    });
    assert.ok(delta < 0.01, "Изменился первый экран " + width);
    // New copy, controls and section padding affect vertical position.
    // Keep media sizes, gutters, non-overlap and original aspect ratios.
    for (const [i, row] of now.entries()) {
      const [name, top, left, w, h] = row;
      assert.ok(
        Math.abs(left - old[i][2]) <= 1 && Math.abs(w - old[i][3]) <= 1,
        name + " границы",
      );
      if (!["#teacher", "#family"].includes(name))
        assert.ok(Math.abs(h - old[i][4]) <= 1, name + " высота");
      if (i > 0) assert.ok(top >= now[i - 1][1], name + " порядок блоков");
    }
    const beforeLesson = now.find((r) => r[0] === ".para-desk");
    assert.ok(
      now.find((r) => r[0] === "#lesson")[1] >=
        beforeLesson[1] + beforeLesson[4] - 1,
    );
  } finally {
    await before.close();
    await page.close();
  }
}

async function links() {
  const page = await browser.newPage(options(1280, 800));
  await page.goto("/");
  await settle(page);
  try {
    for (const width of [
      320, 338, 360, 375, 390, 414, 540, 541, 600, 650, 651, 768, 950, 951, 990,
      1081, 1190, 1280, 1536,
    ]) {
      await page.setViewportSize({ width, height: 750 });
      if ([320, 541, 951, 1081].includes(width))
        await page.screenshot({
          path: ".local/nav-" + width + ".png",
          clip: { x: 0, y: 0, width, height: 90 },
        });
      const dims = await page.evaluate(() => {
        const boxes = [
          ...document.querySelectorAll(
            ".para-brand,.para-nav a,.para-nav button",
          ),
        ].filter(
          (e) => e.closest(".para-nav") && e.getBoundingClientRect().width > 0,
        );
        const header = document
          .querySelector(".para-nav")
          .getBoundingClientRect();
        const invalid = boxes
          .filter((e) => {
            const b = e.getBoundingClientRect();
            // The optical canvas extends past the hit target. Measure the
            // actual text and hit target independently of decorative pixels.
            const range = document.createRange();
            range.selectNodeContents(e);
            const text = [...range.getClientRects()].filter(
              (r) => r.width && r.height && r.height < 32,
            );
            const hit = document.elementFromPoint(
              b.left + b.width / 2,
              b.top + b.height / 2,
            );
            return (
              b.left < 0 ||
              b.right > innerWidth + 0.5 ||
              b.top < header.top - 0.5 ||
              b.bottom > header.bottom + 0.5 ||
              b.bottom > 80 ||
              !e.contains(hit) ||
              (e.hasAttribute("data-glass-host")
                ? text.some(
                    (r) =>
                      r.left < b.left - 1 ||
                      r.right > b.right + 1 ||
                      r.bottom > b.bottom + 1 ||
                      r.top < b.top - 1,
                  )
                : e.scrollWidth > e.clientWidth + 1 ||
                  e.scrollHeight > e.clientHeight + 1)
            );
          })
          .map((e) => [
            e.textContent,
            e.scrollWidth,
            e.clientWidth,
            e.scrollHeight,
            e.clientHeight,
            e.getBoundingClientRect().toJSON(),
          ]);
        return {
          invalid,
          html: document.documentElement.scrollWidth,
          body: document.body.scrollWidth,
        };
      });
      assert.ok(
        dims.html <= width + 1 &&
          dims.body <= width + 1 &&
          !dims.invalid.length,
        "Шапка " + width + ": " + JSON.stringify(dims),
      );
      const trigger = page
        .locator("header")
        .getByRole("button", { name: "Открыть демо" });
      await trigger.click();
      const menu = page.locator("#nav-open");
      await menu.waitFor({ timeout: 1800 });
      const pop = await menu.boundingBox();
      assert.ok(
        pop.x >= 0 && pop.x + pop.width <= width + 1,
        "Меню демо " + width + " " + JSON.stringify(pop),
      );
      await page.keyboard.press("Escape");
    }
    console.log("Шапка, меню и ссылки на ширине 320–1536 без переполнения");
  } finally {
    await page.close();
  }
}
try {
  const cases = await Promise.allSettled([
    compare(1440, 900),
    compare(390, 844),
    links(),
  ]);
  for (const r of cases)
    if (r.status === "rejected") {
      console.error(r.reason);
      process.exitCode = 1;
    }
} finally {
  await browser.close();
}
