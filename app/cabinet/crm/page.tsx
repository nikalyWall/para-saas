import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ownerCookie } from "../../../lib/account";
import { invoke } from "../../../lib/invoke";
import { AppEntry, overview, type AppParams } from "../../../ui/AppEntry";
import { CRM, type Dashboard } from "../../../ui/CRM";
import "../../styles.css";
import "../../teacher.css";
import "../../journal.css";
import "../../entrance.css";
import "../../desk.css";
import "../../../practice/practice.css";
import "../../../practice/studio.css";
import "../../../practice/glass.css";
import "../../../ui/crm.css";
import "../../../practice/optics.css";
export const metadata = { title: "Кабинет репетитора" };
export default async function Page({
  searchParams,
}: {
  searchParams: AppParams;
}) {
  const cookie = (await cookies()).get(ownerCookie)?.value;
  const snapshot = cookie ? await invoke("crm", cookie) : null;
  if (snapshot === null) redirect("/login?to=crm");
  if (!snapshot) redirect("/account#plans");
  const initial: Dashboard = JSON.parse(JSON.stringify(snapshot));
  return (
    <AppEntry
      view={initial.app}
      params={searchParams}
      role="crm"
      summary={overview(initial)}
    >
      <CRM initial={initial} />
    </AppEntry>
  );
}
