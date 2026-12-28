import type { Metadata, Viewport } from "next";
import { currentAccess } from "../lib/server";
import { env, pilotMode } from "../lib/db";
import { Landing } from "../ui/landing/Landing";
import { Pricing } from "../ui/Pricing";

const title = "Пара — один урок, три кабинета";
const description =
  "Соберите сайт и приложение репетитора бесплатно. Принимайте заявки, проводите видеоуроки с общей доской и проверяйте домашние задания.";
export const metadata: Metadata = {
  title: { absolute: title },
  description,
  openGraph: {
    title,
    description,
    locale: "ru_RU",
    type: "website",
    siteName: "Пара",
    ...(env.SITE_URL && {
      url: env.SITE_URL,
      images: [
        {
          url: new URL("/landing/lesson.jpg", env.SITE_URL),
          width: 1920,
          height: 1080,
          alt: "Пара. Время между уроками теперь ваше.",
        },
      ],
    }),
  },
};
export const viewport: Viewport = { themeColor: "#050506" };

export default async function Home() {
  const access = await currentAccess();
  return (
    <Landing signed={!!access}>
      <Pricing
        signed={!!access}
        active={access?.active ? access.plan : undefined}
        pilot={pilotMode}
      />
    </Landing>
  );
}
