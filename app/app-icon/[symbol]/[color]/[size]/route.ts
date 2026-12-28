import sharp from "sharp";
import {
  symbols,
  brandColors,
  type SymbolName,
} from "../../../../../lib/app-design";

export async function GET(
  _: Request,
  {
    params,
  }: { params: Promise<{ symbol: string; color: string; size: string }> },
) {
  const { symbol, color, size } = await params;
  if (
    !Object.hasOwn(symbols, symbol) ||
    !brandColors.some((c) => c === "#" + color) ||
    !["180", "192", "512"].includes(size)
  ) {
    return new Response(null, { status: 404 });
  }
  const glyph = symbols[symbol as SymbolName].paths
    .map((path) => '<path d="' + path + '"/>')
    .join("");
  const input = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 40 40"><path fill="#${color}" d="M0 0h40v40H0z"/><g transform="translate(8 8)" fill="none" stroke="#fff" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${glyph}</g></svg>`;
  const image = await sharp(Buffer.from(input)).png().toBuffer();
  return new Response(new Uint8Array(image), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public,max-age=604800",
    },
  });
}
