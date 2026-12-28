import { redirect } from "next/navigation";
import { currentSpace } from "../../lib/server";
import { isPlan } from "../../lib/plans";
import { validPreset } from "../../lib/site-start";
import { Builder } from "../../ui/Builder";

export const metadata = { title: "Конструктор сайта и приложения" };
export default async function Studio({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const [params, space] = await Promise.all([searchParams, currentSpace()]);
  if (!space) {
    const next = new URLSearchParams();
    if (isPlan(params.plan)) next.set("plan", params.plan);
    if (validPreset(params.sample)) next.set("sample", params.sample);
    if (params.term === "year") next.set("term", "year");
    redirect("/register" + (next.size ? "?" + next.toString() : ""));
  }
  return (
    <Builder
      initial={space}
      annual={params.term === "year"}
      initialTab={params.tab}
      sample={validPreset(params.sample) ? params.sample : undefined}
      suggested={isPlan(params.plan) ? params.plan : null}
    />
  );
}
