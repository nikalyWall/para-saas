import sharp from "sharp";
import type { NextRequest } from "next/server";
import { ok, Problem } from "./db";
import { read } from "./http";
export async function preparePhoto(req: NextRequest) {
  ok(
    ["image/jpeg", "image/png", "image/webp"].includes(
      req.headers.get("content-type") || "",
    ),
    "Выберите JPEG, PNG или WebP",
    400,
  );
  const bytes = await read(req, 6 * 1024 * 1024);
  const jpeg = bytes.subarray(0, 3).toString("hex") === "ffd8ff";
  const png = bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a";
  const webp =
    bytes.subarray(0, 4).toString() === "RIFF" &&
    bytes.subarray(8, 12).toString() === "WEBP";
  ok(jpeg || png || webp, "Формат фотографии не поддерживается", 400);
  const pic = await sharp(bytes, { limitInputPixels: 24000000 })
    .rotate()
    .resize(1400, 1400, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 84 })
    .toBuffer()
    .catch(() => {
      throw new Problem("Файл повреждён или слишком велик", 400);
    });
  ok(pic.length <= 1500000, "Попробуйте фото меньшего размера", 413);

  return pic.toString("base64");
}
