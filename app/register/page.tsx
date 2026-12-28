import { redirect } from "next/navigation";
import { currentAccess } from "../../lib/server";
import { isPlan, planDestination } from "../../lib/plans";
import { pilotMode } from "../../lib/db";
import { validPreset, validSubject } from "../../lib/site-start";
import { Register } from "../../ui/Register";

export const metadata = { title: "Регистрация преподавателя" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{
    plan?: string | string[];
    term?: string;
    subject?: string;
    sample?: string;
  }>;
}) {
  const [{ plan, term, subject, sample }, access] = await Promise.all([
    searchParams,
    currentAccess(),
  ]);
  if (access)
    redirect(
      isPlan(plan)
        ? planDestination(
            plan,
            access.active ? access.plan : undefined,
            true,
            term === "year" ? "year" : "month",
          )
        : validPreset(sample)
          ? "/studio?sample=" + sample
          : "/studio",
    );
  return (
    <Register
      subject={validSubject(subject) ? subject : undefined}
      preset={validPreset(sample) ? sample : undefined}
      annual={term === "year"}
      initial={isPlan(plan) ? plan : "site"}
      pilot={pilotMode}
    />
  );
}
