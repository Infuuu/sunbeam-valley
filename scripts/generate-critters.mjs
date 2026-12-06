import sharp from "sharp";
import { mkdir } from "node:fs/promises";

/**
 * Tiny supplementary critter sprites for the barnyard and journal cards.
 * Drawn from rectangles on a 32 px grid, then scaled up with nearest-neighbour
 * so the pixels stay as crisp as the world packs.
 */
const palette = {
  ink: "#3a2414",
  white: "#f7f1dc",
  cream: "#e6d6ae",
  brown: "#b8743f",
  brownLight: "#d99a63",
  brownDark: "#7c4726",
  red: "#d94a3a",
  orange: "#e89a32",
  yellow: "#f2d45c",
  yellowShade: "#d8b23c",
};

const hen = (body, wing, head, comb, withComb) => `
<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
  <g fill="none">
    <!-- legs -->
    <path fill="${palette.orange}" d="M13 24h2v5h-2zM19 24h2v5h-2z"/>
    <path fill="${palette.orange}" d="M12 28h3v1h-3zM19 28h3v1h-3z"/>
    <!-- tail -->
    <path fill="${palette.ink}" d="M5 11h6v8H5z"/>
    <path fill="${body}" d="M6 12h5v6H6z"/>
    <path fill="${wing}" d="M7 13h2v4H7z"/>
    <!-- body -->
    <path fill="${palette.ink}" d="M7 13h15v10H7z"/>
    <path fill="${body}" d="M8 14h13v8H8z"/>
    <path fill="${wing}" d="M9 20h11v2H9z"/>
    <!-- wing -->
    <path fill="${wing}" d="M11 16h6v5h-6z"/>
    <path fill="${palette.ink}" d="M11 18h5v1h-5zM11 20h5v1h-5z"/>
    <!-- neck + head -->
    <path fill="${palette.ink}" d="M20 8h8v9h-8z"/>
    <path fill="${head}" d="M21 9h6v7h-6z"/>
    <path fill="${body}" d="M20 15h7v3h-7z"/>
    <!-- comb -->
    ${withComb ? `<path fill="${comb}" d="M22 6h3v2h-3zM25 7h2v2h-2zM22 8h1v1h-1z"/>` : `<path fill="${palette.yellowShade}" d="M23 7h2v2h-2z"/>`}
    <!-- beak, wattle, eye -->
    <path fill="${palette.orange}" d="M27 11h3v2h-3z"/>
    <path fill="${palette.orange}" d="M27 13h2v1h-2z"/>
    <path fill="${comb}" d="M24 16h2v2h-2z"/>
    <path fill="${palette.ink}" d="M24 10h1v1h-1z"/>
  </g>
</svg>`;

const chick = `
<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
  <g fill="none">
    <path fill="${palette.orange}" d="M14 24h2v5h-2zM15 28h3v1h-3z"/>
    <path fill="${palette.ink}" d="M9 16h14v9H9z"/>
    <path fill="${palette.yellow}" d="M10 17h12v7H10z"/>
    <path fill="${palette.yellowShade}" d="M11 21h10v2H11z"/>
    <path fill="${palette.yellowShade}" d="M12 19h5v3h-5z"/>
    <path fill="${palette.ink}" d="M18 11h8v8h-8z"/>
    <path fill="${palette.yellow}" d="M19 12h6v6h-6z"/>
    <path fill="${palette.yellowShade}" d="M19 16h6v2h-6z"/>
    <path fill="${palette.orange}" d="M25 13h3v2h-3z"/>
    <path fill="${palette.ink}" d="M22 13h1v1h-1z"/>
    <path fill="${palette.yellowShade}" d="M20 9h2v2h-2z"/>
  </g>
</svg>`;

const sprites = [
  ["hen-white", hen(palette.white, palette.cream, palette.white, palette.red, true)],
  ["hen-brown", hen(palette.brown, palette.brownLight, palette.brown, palette.red, true)],
  ["chick", chick],
];

await mkdir("public/world/critters", { recursive: true });
for (const [name, svg] of sprites) {
  await sharp(Buffer.from(svg))
    .resize(128, 128, { kernel: "nearest" })
    .png()
    .toFile(`public/world/critters/${name}.png`);
  console.log(`wrote public/world/critters/${name}.png`);
}
