import { ok, Problem, type DB } from "./db";
import { sitePictures, type Site } from "./site";
import { DraftError, readSite } from "./site-schema";

export async function parseSite(
  d: DB,
  teacher: string,
  input: unknown,
): Promise<Site> {
  let site: Site;
  try {
    site = readSite(input);
  } catch (e) {
    if (e instanceof DraftError) throw new Problem(e.message, 400);
    throw e;
  }
  const images = sitePictures(site).map((item) => item.slice(4));
  if (images.length)
    ok(
      (
        await d.rows(
          "select id from portraits where teacher=$1 and id=any($2::uuid[])",
          [teacher, images],
        )
      ).length === images.length,
      "Загрузите фото в свой аккаунт",
      403,
    );
  return site;
}
