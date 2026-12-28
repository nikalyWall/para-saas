import { currentFamily, currentAccess } from "../../lib/server";
import { redirect } from "next/navigation";
export default async function Page() {
  const w = await currentAccess();
  if (w) redirect(!w.active || w.plan === "site" ? "/studio" : "/cabinet/crm");
  if (await currentFamily()) redirect("/cabinet/learn");
  redirect("/login?to=crm");
}
