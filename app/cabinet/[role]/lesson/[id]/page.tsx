import { notFound } from "next/navigation";
import { LessonRoom } from "../../../../lesson/room-page";
export const metadata = { title: "Онлайн-урок" };

// Keep class navigation in the signed-in application's manifest scope.
// The server checks the lesson and the relevant role's session again.
export default async function Page({
  params,
}: {
  params: Promise<{ role: string; id: string }>;
}) {
  const { role, id } = await params;
  if (role !== "crm" && role !== "learn") notFound();
  return <LessonRoom lesson={id} as={role === "crm" ? "owner" : "family"} />;
}
