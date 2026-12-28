import test from "node:test";
import assert from "node:assert/strict";
import { demo, isHostedDemo } from "../lib/demo";
import { perform } from "../lib/service";
import { Problem } from "../lib/db";
test("Онлайн-демо ограничено проектом «Пара» и отдельным окружением", () => {
  const vars = {
    VERCEL: "1",
    VERCEL_ENV: "production",
    VERCEL_PROJECT_ID: demo.projectId,
  };
  assert.equal(isHostedDemo(vars), true);
  for (const override of [
    { VERCEL: "" },
    { VERCEL_ENV: "preview" },
    { VERCEL_PROJECT_ID: "another" },
    { PARA_DATABASE_URL: "custom" },
    { PARA_PLAN_MODE: "manual" },
  ]) {
    assert.equal(isHostedDemo({ ...vars, ...override }), false);
  }
  assert.equal(isHostedDemo({}), false);
});
test("Сервис принимает только перечисленные операции", async () => {
  for (const name of ["unknown", "constructor", "toString"]) {
    await assert.rejects(
      perform(name as "health", null),
      (e: unknown) => e instanceof Problem && e.code === 400,
    );
  }
});
