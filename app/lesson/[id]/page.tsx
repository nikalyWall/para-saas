import { LessonRoom } from "../room-page";
export const metadata = { title: "Онлайн-урок" };
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ as?: string }>;
}) {
  const { id: lesson } = await params;
  return (
    <LessonRoom
      lesson={lesson}
      as={(await searchParams).as === "family" ? "family" : "owner"}
    />
  );
}
