import { publishedApp } from "./app-state";
import { sitePictures, visibleSite } from "./site";
import type { Plan } from "./plans";
import { entitled } from "./plans";
import { studyAccess, type SessionKeys } from "./study-access";
import { uploadStudyPhoto, studyPhoto } from "./learning";
import { actionRequest } from "./commands";
import { owner } from "./account";
import { family, portal, dashboard } from "./families";
import { publicSite, space } from "./workspace";
import { lockWorkspace, ok, tx, paidSql, pilotMode } from "./db";

// The server and the demo worker use the same finite set of operations.
// Every user action is authorized from its own session, including projections.
export const operations = {
  action: actionRequest,
  health: async (_: null) =>
    tx(async (d) => {
      await d.rows(
        "select w.paid_until,o.period from workspaces w join site_inquiries i on w.teacher=i.teacher join demo_orders o on o.teacher=w.teacher join studio_steps s on s.teacher=w.teacher join assignments a on a.teacher=w.teacher cross join lesson_rooms limit 0",
      );
      return true;
    }),
  plan: (raw: string): Promise<{ plan: Plan; active: boolean } | null> =>
    tx(async (d) => {
      const id = await owner(d, raw);
      if (!id) return null;
      const w = await d.one(
        "select plan," + paidSql + " active from workspaces w where teacher=$1",
        [id],
      );
      return w ? { plan: w.plan, active: !pilotMode || w.active } : null;
    }),
  space: (raw: string) =>
    tx(async (d) => {
      const id = await owner(d, raw);
      return id ? space(d, id) : null;
    }),
  family: (raw: string) => tx((d) => family(d, raw)),
  crm: (raw: string) =>
    tx(async (d) => {
      const id = await owner(d, raw);
      if (!id) return null;
      const plan = await lockWorkspace(d, id);
      if (!entitled(plan, "crm")) return false as const;
      return dashboard(d, id, plan);
    }),
  diary: (raw: string) =>
    tx(async (d) => {
      const id = await family(d, raw);
      return id ? portal(d, id, { action: "portal" }) : null;
    }),
  app: ({ raw, role }: { raw: string; role: "crm" | "learn" }) =>
    tx(async (d) => {
      if (role === "crm") {
        const id = await owner(d, raw);
        return id ? publishedApp(d, id, "teacher") : null;
      }
      const a = await family(d, raw);
      return a ? publishedApp(d, a.teacher, a.role) : null;
    }),
  site: (slug: string) => tx((d) => publicSite(d, slug)),
  canStudyUpload: (input: SessionKeys & { as: string; workspace: string }) =>
    tx(async (d) => {
      const a = await studyAccess(d, input, input.as, input.workspace);
      ok(a.role !== "parent" && a.workspace === input.workspace);
      return true;
    }),
  saveStudyPhoto: (
    input: SessionKeys & { as: string; workspace: string; data: string },
  ) =>
    tx(async (d) => {
      const a = await studyAccess(d, input, input.as, input.workspace);
      ok(a.workspace === input.workspace);
      return uploadStudyPhoto(d, a, input.data);
    }),
  studyPhoto: (input: SessionKeys & { as: string; id: string }) =>
    tx(async (d) => {
      const a = await studyAccess(d, input, input.as);
      return studyPhoto(d, a, input.id);
    }),
  canUpload: (raw: string) =>
    tx(async (d) => {
      const id = await owner(d, raw);
      ok(id, "Для загрузки фото войдите в аккаунт", 401);
      await d.throttle("portrait:" + id, 25);
      return true;
    }),
  storePortrait: ({ raw, data }: { raw: string; data: string }) =>
    tx(async (d) => {
      const id = await owner(d, raw);
      ok(id, "Для загрузки фото войдите в аккаунт", 401);
      await lockWorkspace(d, id);
      const pic = Buffer.from(data, "base64");
      ok(pic.length <= 1500000, "Попробуйте фото меньшего размера", 413);
      const count = await d.one(
        "select count(*) n from portraits where teacher=$1",
        [id],
      );
      ok(count.n < 100, "Достигнут лимит в 100 фотографий", 409);
      const row = await d.one(
        "insert into portraits(teacher,data) values($1,$2) returning id",
        [id, pic],
      );
      return { image: "pic:" + row.id };
    }),
  picture: ({ raw, id }: { raw: string; id: string }) =>
    tx(async (d) => {
      const user = await owner(d, raw);
      const row = await d.one(
        `select p.teacher,case when ${paidSql} then w.published end published from portraits p join workspaces w on p.teacher=w.teacher where p.id=$1`,
        [id],
      );
      if (
        !row ||
        (row.teacher !== user &&
          (!row.published ||
            !sitePictures(visibleSite(row.published)).includes("pic:" + id)))
      )
        return null;
      const r = await d.one("select data from portraits where id=$1", [id]);
      return r ? Buffer.from(r.data).toString("base64") : null;
    }),
};
export type Operation = keyof typeof operations;
export type Input<K extends Operation> = Parameters<(typeof operations)[K]>[0];
export type Output<K extends Operation> = Awaited<
  ReturnType<(typeof operations)[K]>
>;
export async function perform<K extends Operation>(
  name: K,
  input: Input<K>,
): Promise<Output<K>> {
  ok(Object.hasOwn(operations, name), "Неизвестная операция", 400);
  const run = operations[name] as (value: Input<K>) => Promise<Output<K>>;
  return run(input);
}
