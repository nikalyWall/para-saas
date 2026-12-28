import { notFound } from "next/navigation";
import { makeSite } from "../../../lib/site";
import { lessonTemplates, startFrom } from "../../../lib/site-presets";
import { validPreset } from "../../../lib/site-start";
import { ExampleDemo } from "../../../ui/ExampleDemo";

type Params = { params: Promise<{ preset: string }> };
export async function generateMetadata({ params }: Params) {
  const { preset } = await params;
  if (!validPreset(preset)) notFound();
  return { title: lessonTemplates[preset].label + " · Пример сайта" };
}

export default async function Example({ params }: Params) {
  const { preset } = await params;
  if (!validPreset(preset)) notFound();
  const site = startFrom(makeSite("Анна Белова"), preset);
  return <ExampleDemo preset={preset} site={site} />;
}
