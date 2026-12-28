import { redirect } from "next/navigation";
import { currentAccess } from "../../lib/server";
import { isPlan, planDestination } from "../../lib/plans";
import { SignIn } from "../../ui/SignIn";
export const metadata = { title: "Вход" };
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ to?: string; plan?: string | string[] }>;
}) {
  const [{ to, plan }, access] = await Promise.all([
    searchParams,
    currentAccess(),
  ]);
  const target =
    to === "crm" ? "/cabinet/crm" : to === "account" ? "/account" : "/studio";
  if (access)
    redirect(
      isPlan(plan)
        ? planDestination(plan, access.active ? access.plan : undefined, true)
        : target,
    );
  return <SignIn target={isPlan(plan) ? planDestination(plan) : target} />;
}
