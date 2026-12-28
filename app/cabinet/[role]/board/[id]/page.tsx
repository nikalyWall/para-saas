import { notFound } from "next/navigation";
import { SavedBoard } from "../../../../../ui/SavedBoard";
export const metadata = { title: "Доска занятия" };
export default async function Page({
  params,
}: {
  params: Promise<{ role: string; id: string }>;
}) {
  const { role, id } = await params;
  if (role !== "crm" && role !== "learn") notFound();
  return <SavedBoard lesson={id} role={role} />;
}
