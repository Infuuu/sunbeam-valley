export type Palette = Record<string, string>;

/** Draw a character-matrix pixel sprite onto a canvas context. */
export function drawArt(
  ctx: CanvasRenderingContext2D,
  rows: string[],
  palette: Palette,
  scale = 1,
) {
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === "." || ch === " ") continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
}

/** Turn a character-matrix sprite into a data URL usable in <img src>. */
export function artToDataUrl(rows: string[], palette: Palette, scale = 4): string {
  const w = Math.max(...rows.map((r) => r.length));
  const h = rows.length;
  const canvas = document.createElement("canvas");
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  drawArt(ctx, rows, palette, scale);
  return canvas.toDataURL();
}
