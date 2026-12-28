import { tx, ok, str, digest, lockWorkspace } from "./db";

import {
  ownerCookie,
  familyCookie,
  lifetime,
  owner,
  login,
  register,
  changePassword,
  emailAddress,
} from "./account";
import { space, addressAvailable, edit, milestone } from "./workspace";
import { switchPlan, testCheckout } from "./billing";
import {
  family,
  familyView,
  portal,
  exchange,
  accessDuration,
  crmAction,
} from "./families";
import { studyAction } from "./learning";
import { studyAccess } from "./study-access";
import { classroom } from "./classroom";
import { sendInquiry } from "./inquiries";
import { booking, receipt } from "./bookings";

type ActionInput = {
  x: Record<string, any>;
  ownerKey: string;
  familyKey: string;
  ip: string;
};
type Reply = {
  body: unknown;
  cookie?: { name: string; value: string; minutes: number };
};
const json = (body: unknown = {}): Reply => ({ body: body ?? {} });
const setCookie = (
  reply: Reply,
  name: string,
  value: string,
  minutes: number,
): Reply => ({ ...reply, cookie: { name, value, minutes } });

// Only the Next.js handler supplies cookies and network metadata.
export async function actionRequest({
  x,
  ownerKey,
  familyKey,
  ip,
}: ActionInput): Promise<Reply> {
  const action = str(x.action, 32);
  if (action === "register" || action === "login") {
    const email = emailAddress(x.email);
    await tx(async (d) => {
      await d.throttle("entrance:" + ip, 180);
      await d.throttle("entrance:" + email, 12);
    });
    const raw = action === "login" ? await login(x) : await register(x);
    return setCookie(json({ ok: true }), ownerCookie, raw, lifetime);
  }
  if (action === "logout") {
    if (x.as === "family") {
      if (x.workspace && familyKey)
        ok(
          x.workspace === familyView(familyKey),
          "Открыт другой дневник. Обновите страницу.",
          409,
        );
      await tx((d) =>
        d.rows("delete from access_keys where key_hash=$1", [
          digest(familyKey),
        ]),
      );
      return setCookie(json(), familyCookie, "", 0);
    }
    await tx(async (d) => {
      if (x.workspace) {
        const current = await owner(d, ownerKey);
        ok(
          !current || current === x.workspace,
          "Открыт другой аккаунт. Обновите страницу.",
          409,
        );
      }
      await d.rows("delete from tokens where digest=$1 and purpose='owner'", [
        digest(ownerKey),
      ]);
    });
    return setCookie(json(), ownerCookie, "", 0);
  }
  if (action === "exchange") {
    await tx((d) => d.throttle("join:" + ip, 80));
    const raw = await tx((d) => exchange(d, x.token));
    return setCookie(json({ ok: true }), familyCookie, raw, accessDuration);
  }
  if (action === "inquiry") {
    await tx((d) => d.throttle("inquiry:" + ip, 30));
    return json(await tx((d) => sendInquiry(d, x)));
  }
  if (["availability", "book", "receipt"].includes(action)) {
    await tx((d) =>
      d.throttle("booking:" + ip + ":" + action, action === "book" ? 36 : 400),
    );
    return json(
      await tx((d) => (action === "receipt" ? receipt(d, x) : booking(d, x))),
    );
  }
  if (action.startsWith("room") || action.startsWith("study"))
    return json(
      await tx(async (d) => {
        const actor = await studyAccess(
          d,
          { ownerKey, familyKey },
          x.as,
          x.workspace,
        );
        return action.startsWith("room")
          ? classroom(d, actor, x)
          : studyAction(d, actor, x);
      }),
    );
  if (x.as === "family")
    return json(
      await tx(async (d) => {
        const a = await family(d, familyKey);
        ok(
          a,
          "Доступ закрыт. Попросите преподавателя прислать новое приглашение.",
          401,
        );
        return portal(d, a, x);
      }),
    );
  if (action === "password")
    await tx((d) => d.throttle("change:" + ownerKey, 10));
  return json(
    await tx(async (d) => {
      const id = await owner(d, ownerKey);
      ok(id, "Сначала войдите в кабинет", 401);
      if (x.workspace)
        ok(
          x.workspace === id,
          "Открыт другой аккаунт. Обновите страницу.",
          409,
        );
      const plan = await lockWorkspace(d, id);
      switch (action) {
        case "milestone":
          ok(
            x.workspace === id &&
              ["preview", "pricing", "checkout", "declined"].includes(x.step),
            "Выберите шаг конструктора",
            400,
          );
          return milestone(d, id, x.step);
        case "space":
          return space(d, id);
        case "slug":
          return addressAvailable(d, id, str(x.slug, 40));
        case "checkout":
        case "changeTestPlan": {
          const created = await testCheckout(d, id, x);
          if (created && action === "checkout")
            return edit(d, id, { ...x, action: "publish" });
          return space(d, id);
        }
        case "save":
        case "publish":
        case "restore":
        case "unpublish":
          return edit(d, id, x);
        case "plan":
          return switchPlan(d, id, x.plan, "user");
        case "password":
          return changePassword(d, id, ownerKey, x);
        default:
          return crmAction(d, id, plan, x);
      }
    }),
  );
}
