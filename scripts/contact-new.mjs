import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const groups = [
  { name: 'houses', root: 'assets/new/houses/stitch_sunbeam_valley_pixel_ui', cols: 7 },
  { name: 'trees', root: 'assets/new/world/stitch_sunbeam_valley_pixel_ui', filter: /^tree_/ },
  { name: 'tiles', root: 'assets/new/world/stitch_sunbeam_valley_pixel_ui', filter: /^tile_/ },
  { name: 'props', root: 'assets/new/world/stitch_sunbeam_valley_pixel_ui', filter: /^world_prop_/ },
  { name: 'flora-a', root: 'assets/new/crops/stitch_sunbeam_valley_pixel_ui', filter: /^flora_0/ },
  { name: 'flora-b', root: 'assets/new/crops/stitch_sunbeam_valley_pixel_ui', filter: /^flora_1/ },
];
fs.mkdirSync('assets/new/contact', { recursive: true });
for (const g of groups) {
  const dirs = fs.readdirSync(g.root).filter((d) => !g.filter || g.filter.test(d)).sort();
  const imgs = [];
  for (const d of dirs) imgs.push({ name: d, file: path.join(g.root, d, 'screen.png') });
  const metas = await Promise.all(imgs.map(async (i) => ({ ...i, meta: await sharp(i.file).metadata() })));
  const cellW = Math.max(...metas.map((i) => i.meta.width)) + 24;
  const cellH = Math.max(...metas.map((i) => i.meta.height)) + 42;
  const cols = g.cols ?? 8;
  const rows = Math.ceil(imgs.length / cols);
  const W = cols * cellW, H = rows * cellH;
  const comps = [];
  for (let idx = 0; idx < metas.length; idx++) {
    const { file, name, meta } = metas[idx];
    const x = (idx % cols) * cellW, y = Math.floor(idx / cols) * cellH;
    const label = Buffer.from(`<svg width="${cellW}" height="30"><text x="8" y="20" font-family="monospace" font-size="13" fill="#f5e6c8">${name}</text></svg>`);
    comps.push({ input: label, left: x, top: y + cellH - 30 });
    comps.push({
      input: await sharp(file).resize({ width: Math.min(meta.width, cellW - 20), height: Math.min(meta.height, cellH - 40), fit: 'inside', kernel: 'nearest' }).png().toBuffer(),
      left: x + Math.floor((cellW - Math.min(meta.width, cellW - 20)) / 2),
      top: y + Math.floor((cellH - 30 - Math.min(meta.height, cellH - 40)) / 2),
    });
  }
  const bg = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <rect width="100%" height="100%" fill="#241a12"/>
    ${Array.from({ length: cols + 1 }, (_, i) => `<rect x="${i * cellW}" y="0" width="1" height="${H}" fill="#4a3525"/>`).join('')}
    ${Array.from({ length: rows + 1 }, (_, i) => `<rect x="0" y="${i * cellH}" width="${W}" height="1" fill="#4a3525"/>`).join('')}
  </svg>`);
  await sharp({ create: { width: W, height: H, channels: 4, background: '#241a12' } })
    .composite([{ input: bg, left: 0, top: 0 }, ...comps])
    .png()
    .toFile(`assets/new/contact/${g.name}.png`);
  console.log(g.name, imgs.length, W, H);
}
