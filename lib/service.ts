import type { Plan } from "./plans";
import { entitled } from "./plans";
import { actionRequest } from "./commands";
import { owner } from "./account";
import { family, portal, dashboard } from "./families";
import { publicSite, space } from "./workspace";
import { lockWorkspace, ok, tx } from "./db";

// The server and the demo worker use the same finite set of operations.
// Every user action is authorized from its own session, including projections.
export const operations = {
  action: actionRequest,
  health: async (_: null) =>
    tx(async (d) => {
      await d.rows("select 1 from workspaces limit 0");
      return true;
    }),
  plan: (raw: string): Promise<Plan | null> =>
    tx(async (d) => {
      const id = await owner(d, raw);
      if (!id) return null;
      const w = await d.one("select plan from workspaces where teacher=$1", [
        id,
      ]);
      return w?.plan ?? null;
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
  site: (slug: string) => tx((d) => publicSite(d, slug)),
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
      const r = await d.one(
        `select p.data from portraits p join workspaces w on p.teacher=w.teacher where p.id=$1 and (
       p.teacher=$2 or w.published->>'image'=$3 or w.published->'blocks' @> $4::jsonb)`,
        [
          id,
          user,
          "pic:" + id,
          JSON.stringify([
            { visible: true, kind: "photo", image: "pic:" + id },
          ]),
        ],
      );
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
