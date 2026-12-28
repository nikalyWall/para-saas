import assert from "node:assert/strict";

// For solid controls in the CRM, catch light-on-white regressions that
// happen when a component is mounted outside the theme's CSS scope.
export async function checkText(locator) {
  await locator.first().waitFor();
  const results = await locator.evaluateAll((elements) => {
    function components(value) {
      return value.match(/[0-9.]+/g).map(Number);
    }
    function over(rgb, back) {
      const opacity = rgb[3] ?? 1;
      return back.map((v, i) => v * (1 - opacity) + rgb[i] * opacity);
    }
    function luminance(rgb) {
      return rgb
        .map((v) => v / 255)
        .reduce(
          (sum, v, i) =>
            sum +
            [0.2126, 0.7152, 0.0722][i] *
              (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
          0,
        );
    }
    return elements
      .filter((el) => el.getClientRects().length > 0)
      .map((el) => {
        const chain = [];
        for (let node = el; node; node = node.parentElement)
          chain.unshift(getComputedStyle(node));
        const bg = chain.reduce(
          (pixel, style) => over(components(style.backgroundColor), pixel),
          [255, 255, 255],
        );
        const fg = over(components(chain.at(-1).color), bg);
        const light = luminance(fg),
          dark = luminance(bg);
        return {
          label: el.textContent.trim().slice(0, 45),
          ratio:
            (Math.max(light, dark) + 0.05) / (Math.min(light, dark) + 0.05),
        };
      });
  });
  assert.ok(results.length, "Элементы должны быть видимыми");
  for (const { label, ratio } of results)
    assert.ok(ratio >= 4.5, label + " · контраст " + ratio.toFixed(2));
}
