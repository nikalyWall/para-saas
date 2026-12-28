import { owner, base, random } from "./api-helper.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";

export async function classContext() {
  const tutor = await owner(),
    child = await owner(),
    parent = await owner(),
    other = await owner();
  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
      "--mute-audio",
    ],
  });
  const pages = [],
    errors = [];
  async function close() {
    await browser.close();
    for (const user of [tutor, child, parent, other]) await user.close();
  }
  async function page(user, w = 1340) {
    const p = await browser.newPage({
      baseURL: base,
      storageState: await user.ctx.storageState(),
      viewport: { width: w, height: w < 720 ? 840 : 900 },
      locale: "ru-RU",
      reducedMotion: "reduce",
      isMobile: w < 720,
      hasTouch: w < 720,
    });
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", async (r) => {
      if (r.status() >= 400 && r.url() === base + "/api")
        console.log(
          "Класс",
          r.status(),
          (await r.json().catch(() => ({}))).error,
        );
    });
    p.setDefaultTimeout(10500);
    pages.push(p);
    return p;
  }
  async function invite(role, user, id) {
    const issued = await tutor.api("grant", { role, student: id });
    await user.api("exchange", { token: issued.link.split("#")[1] });
    return user.api("portal", {}, 200, "family");
  }
  async function start() {
    let w = await tutor.register("crm");
    w = await tutor.publish(
      await tutor.store(w, {
        ...w.draft,
        slug: "study-" + random(),
        booking: true,
        links: { ...w.draft.links, telegram: "@study_example" },
      }),
    );
    const student = (
      await tutor.api("student", {
        name: "Андрей Волков",
        contact: "child@example.invalid",
      })
    ).id;
    const secret = (
      await tutor.api("student", {
        name: "Другой ученик",
        contact: "second@example.invalid",
      })
    ).id;
    const start = (await tutor.api("dashboard")).slots[10].start;
    const lesson = (
      await tutor.api("create", {
        student,
        minutes: 60,
        count: 1,
        start,
        meeting: "online",
      })
    ).ids[0];
    const pupil = await invite("student", child, student);
    const second = await invite("student", other, secret);
    await tutor.api("grant", { role: "parent", student }, 403);
    await tutor.api("bind", {}, 403);
    return { workspace: w.teacher, student, lesson, pupil, secret, second };
  }
  const shot = async (p, name) => {
    await p.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        [...document.querySelectorAll("dialog[open] img")].map((img) => {
          img.loading = "eager";
          return img.decode();
        }),
      );
    });
    await p.screenshot({
      path: ".local/builder-qa/" + name + ".png",
      fullPage: !(await p.locator("dialog[open]").count()),
    });
  };
  async function verify() {
    for (const p of pages) {
      if (p.isClosed()) continue;
      const sizes = await p.evaluate(() => [
        innerWidth,
        document.documentElement.scrollWidth,
      ]);
      assert.ok(sizes[1] <= sizes[0] + 1, p.url() + " " + sizes.join(" "));
    }
    assert.deepEqual(errors, []);
  }
  return {
    tutor,
    child,
    parent,
    other,
    invite,
    page,
    start,
    shot,
    verify,
    close,
    errors,
    pages,
  };
}
export const click = (p, name) =>
  p.getByRole("button", { name, exact: true }).click();
export const field = (p, name, text) =>
  p.getByLabel(name, { exact: true }).fill(text);
