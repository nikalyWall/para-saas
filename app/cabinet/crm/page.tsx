import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ownerCookie } from "../../../lib/account";
import { invoke } from "../../../lib/invoke";
import { AppMeta } from "../../../ui/Install";
import { CRM } from "../../../ui/CRM";
import "../../styles.css";
import "../../teacher.css";
import "../../journal.css";
import "../../entrance.css";
import "../../desk.css";
import "../../../practice/practice.css";
import "../../../practice/studio.css";
import "../../../practice/glass.css";
import "../../../ui/crm.css";
export const metadata = { title: "Кабинет репетитора" };
export default async function Page() {
  const cookie = (await cookies()).get(ownerCookie)?.value;
  const snapshot = cookie ? await invoke("crm", cookie) : null;
  if (snapshot === null) redirect("/login?to=crm");
  if (!snapshot) redirect("/account#plans");
  return (
    <>
      {snapshot.plan === "full" && <AppMeta role="crm" />}
      <CRM initial={JSON.parse(JSON.stringify(snapshot))} />
    </>
  );
}
