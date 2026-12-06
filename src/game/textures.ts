import Phaser from "phaser";
import type { CropType } from "../data/crops";
import { TILE, VIEW_H, VIEW_W } from "./worldAssets";

export type { CropType } from "../data/crops";
export type Dir = "down" | "up" | "right";

type Ctx = CanvasRenderingContext2D;
type SourceImage = HTMLImageElement | HTMLCanvasElement | ImageBitmap;

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const cropStageKey = (type: CropType, stage: number) => `crop-${type}-${stage}`;

/**
 * Terrain indices inside the generated "terrain" tileset.
 * Each family reserves a run of variants so a tile keeps its look when it is
 * tilled, watered, or broken back down.
 */
export const T = {
  GRASS: 0,
  DIRT: 8,
  SOIL: 16,
  WET: 24,
  STONE: 32,
  SAND: 40,
  WOOD: 48,
} as const;

export const VARIANTS = {
  grass: 4,
  meadow: 4,
  dirt: 6,
  soil: 4,
  wet: 4,
  stone: 4,
  sand: 4,
  wood: 2,
} as const;

export const isGrassTile = (i: number) => i >= T.GRASS && i < T.GRASS + 8;
export const isDirtTile = (i: number) => i >= T.DIRT && i < T.DIRT + VARIANTS.dirt;
export const isSoilTile = (i: number) => i >= T.SOIL && i < T.SOIL + VARIANTS.soil;
export const isWetTile = (i: number) => i >= T.WET && i < T.WET + VARIANTS.wet;
export const isTillableTile = (i: number) => isGrassTile(i) || isDirtTile(i);

function makeTex(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: Ctx, rnd: () => number) => void,
  seed = 7,
) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, w, h)!;
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx, mulberry32(seed));
  tex.refresh();
}

/* ------------------------------------------------------------------ */
/* farmer                                                              */
/* ------------------------------------------------------------------ */

function drawFarmer(ctx: Ctx, dir: Dir, frame: number) {
  const skin = "#f2c79c";
  const skinShade = "#d8a477";
  const hair = "#6b4327";
  const hairLight = "#8a5a33";
  const hat = "#e8c75a";
  const hatShade = "#c9a13b";
  const hatLight = "#f6dd7f";
  const band = "#a8643a";
  const shirt = "#f2e3c0";
  const shirtShade = "#d8c398";
  const denim = "#4f7aa8";
  const denimDark = "#3d5f86";
  const kerchief = "#c94a4a";
  const boot = "#3a2618";
  const sole = "#24160f";
  const ink = "#2a1a12";

  const bob = frame === 1 ? 1 : 0;
  const swing = frame === 1 ? 1 : 0;
  const r = (color: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };

  // legs
  if (dir === "right") {
    r(denim, 14, 32, 6, 9 + swing);
    r(denim, 19, 33, 5, 8 - swing);
    r(denimDark, 14, 36, 6, 2);
    r(boot, 13, 41 + swing, 8, 4);
    r(sole, 13, 44 + swing, 8, 1);
    r(boot, 20, 41 - swing, 6, 4);
    r(sole, 20, 44 - swing, 6, 1);
  } else {
    r(denim, 10, 33, 5, 8 + swing);
    r(denim, 17, 33, 5, 8 + (1 - swing));
    r(denimDark, 10, 36, 5, 2);
    r(denimDark, 17, 36, 5, 2);
    r(boot, 9, 41 + swing, 7, 4);
    r(sole, 9, 44 + swing, 7, 1);
    r(boot, 17, 41 + (1 - swing), 7, 4);
    r(sole, 17, 44 + (1 - swing), 7, 1);
  }

  // torso
  const top = 20 + bob;
  r(shirt, 7, top, 18, 7);
  r(shirtShade, 7, top + 5, 18, 2);
  r(denim, 8, top + 6, 16, 9);
  r(denimDark, 8, top + 12, 16, 3);
  r(denim, 10, top, 3, 7);
  r(denim, 19, top, 3, 7);
  r(kerchief, 12, top, 8, 3);
  r(kerchief, 14, top + 3, 4, 2);
  r(denimDark, 15, top + 8, 4, 3);
  r(hatLight, 10, top + 2, 1, 1);
  r(hatLight, 21, top + 2, 1, 1);

  // arms
  if (dir === "right") {
    r(shirt, 19, top + 1, 4, 5);
    r(shirtShade, 19, top + 5, 4, 2);
    r(skin, 20, top + 7, 3, 4);
    r(skinShade, 20, top + 10, 3, 1);
  } else {
    r(shirt, 4, top + 1, 3, 6);
    r(shirt, 25, top + 1, 3, 6);
    r(shirtShade, 4, top + 6, 3, 2);
    r(shirtShade, 25, top + 6, 3, 2);
    r(skin, 4, top + 8, 3, 4);
    r(skin, 25, top + 8, 3, 4);
  }

  // head
  const headY = 10 + bob;
  if (dir === "up") {
    r(hair, 9, headY, 14, 11);
    r(hairLight, 10, headY + 1, 3, 7);
    r(skinShade, 10, headY + 8, 12, 2);
    r(hair, 8, headY + 6, 2, 5);
    r(hair, 22, headY + 6, 2, 5);
  } else if (dir === "right") {
    r(skin, 10, headY, 13, 11);
    r(hair, 9, headY, 8, 8);
    r(hairLight, 10, headY + 1, 3, 5);
    r(skinShade, 10, headY + 9, 12, 2);
    r(ink, 21, headY + 5, 2, 2);
    r(ink, 18, headY + 4, 1, 2);
    r(skinShade, 12, headY + 5, 2, 3);
    r(ink, 17, headY + 8, 3, 1);
    r(ink, 14, headY + 10, 5, 1);
  } else {
    r(skin, 10, headY, 12, 11);
    r(hair, 8, headY, 16, 4);
    r(hair, 8, headY + 2, 2, 7);
    r(hair, 22, headY + 2, 2, 7);
    r(hairLight, 10, headY + 1, 4, 2);
    r(skinShade, 10, headY + 9, 12, 2);
    r(ink, 13, headY + 5, 2, 2);
    r(ink, 18, headY + 5, 2, 2);
    r(ink, 15, headY + 9, 4, 1);
    r(skinShade, 14, headY + 8, 1, 1);
  }

  // straw hat
  r(hatShade, 4, 7 + bob, 24, 3);
  r(hat, 5, 7 + bob, 22, 2);
  r(hatLight, 6, 7 + bob, 8, 1);
  r(hatShade, 11, 2 + bob, 11, 6);
  r(hat, 12, 2 + bob, 9, 5);
  r(hatLight, 13, 3 + bob, 3, 1);
  r(band, 12, 5 + bob, 9, 2);
  r(hatShade, 4, 7 + bob, 2, 3);
}

function outlineFarmer(temp: HTMLCanvasElement, ctx: Ctx, w: number, h: number) {
  const src = temp.getContext("2d")!.getImageData(0, 0, w, h);
  const out = ctx.createImageData(w, h);
  const at = (x: number, y: number) =>
    x < 0 || y < 0 || x >= w || y >= h ? 0 : src.data[(y * w + x) * 4 + 3];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (src.data[i + 3] > 24) continue;
      if (
        at(x - 1, y) > 24 ||
        at(x + 1, y) > 24 ||
        at(x, y - 1) > 24 ||
        at(x, y + 1) > 24
      ) {
        out.data[i] = 30;
        out.data[i + 1] = 18;
        out.data[i + 2] = 10;
        out.data[i + 3] = 255;
      }
    }
  }
  ctx.putImageData(out, 0, 0);
  ctx.drawImage(temp, 0, 0);
}

function makeFarmerTex(scene: Phaser.Scene, key: string, dir: Dir, frame: number) {
  const w = 32;
  const h = 46;
  const temp = document.createElement("canvas");
  temp.width = w;
  temp.height = h;
  const tctx = temp.getContext("2d")!;
  tctx.imageSmoothingEnabled = false;
  drawFarmer(tctx, dir, frame);

  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, w, h)!;
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  outlineFarmer(temp, ctx, w, h);
  tex.refresh();
}

/* ------------------------------------------------------------------ */
/* terrain textures                                                    */
/* ------------------------------------------------------------------ */

type GroundKind = "grass" | "dirt" | "stone" | "sand" | "soil" | "wood";

function drawQuadrant(
  ctx: Ctx,
  img: SourceImage,
  sx: number,
  sy: number,
  s: number,
  dx: number,
  dy: number,
  flipX: boolean,
  flipY: boolean,
) {
  ctx.save();
  ctx.translate(dx + (flipX ? 128 : 0), dy + (flipY ? 128 : 0));
  ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
  ctx.drawImage(img, sx, sy, s, s, 0, 0, 128, 128);
  ctx.restore();
}

function overlayGroundNoise(ctx: Ctx, kind: GroundKind, rnd: () => number) {
  const palettes: Record<GroundKind, string[]> = {
    grass: ["#4c7a2e", "#6ea13b", "#8abb53", "#a6cf6d"],
    dirt: ["#8f5f35", "#b07845", "#ca945f", "#6f4728"],
    stone: ["#5d554b", "#8d8378", "#b6ab9d", "#6e7c55"],
    sand: ["#d8bd82", "#e5ce98", "#c8a96a", "#b69658"],
    soil: ["#4a2d1c", "#74503a", "#8a5d3d", "#382115"],
    wood: ["#8a5c33", "#b17c46", "#caa066", "#6d4527"],
  };
  const palette = palettes[kind];
  const density = kind === "grass" ? 780 : kind === "soil" ? 260 : 420;
  for (let i = 0; i < density; i++) {
    const x = Math.floor(rnd() * 256);
    const y = Math.floor(rnd() * 256);
    ctx.fillStyle = palette[Math.floor(rnd() * palette.length)];
    if (kind === "grass") {
      ctx.fillRect(x, y, rnd() < 0.15 ? 2 : 1, 1);
      if (rnd() < 0.08) ctx.fillRect(x, y + 1, 1, 2);
    } else {
      ctx.globalAlpha = 0.28 + rnd() * 0.38;
      ctx.fillRect(x, y, 1 + (rnd() < 0.2 ? 1 : 0), 1);
      ctx.globalAlpha = 1;
    }
  }

  if (kind === "grass") {
    for (let i = 0; i < 32; i++) {
      const x = Math.floor(rnd() * 252) + 2;
      const y = Math.floor(rnd() * 252) + 2;
      const flower = rnd();
      if (flower < 0.48) {
        ctx.fillStyle = "#f5f0d4";
        ctx.fillRect(x - 1, y, 3, 1);
        ctx.fillRect(x, y - 1, 1, 3);
        ctx.fillStyle = "#e8c04a";
        ctx.fillRect(x, y, 1, 1);
      } else if (flower < 0.72) {
        ctx.fillStyle = "#e8c04a";
        ctx.fillRect(x, y, 1, 1);
      } else if (flower < 0.88) {
        ctx.fillStyle = "#d6e5f2";
        ctx.fillRect(x, y, 1, 1);
      } else {
        ctx.fillStyle = "#b47fae";
        ctx.fillRect(x, y, 1, 1);
      }
    }
  } else if (kind === "dirt") {
    for (let i = 0; i < 22; i++) {
      const x = Math.floor(rnd() * 250) + 2;
      const y = Math.floor(rnd() * 250) + 2;
      ctx.fillStyle = rnd() < 0.5 ? "#7d6e5a" : "#9b8a74";
      ctx.fillRect(x, y, 1 + Math.floor(rnd() * 3), 1);
    }
  } else if (kind === "stone") {
    for (let i = 0; i < 20; i++) {
      const x = Math.floor(rnd() * 250) + 3;
      const y = Math.floor(rnd() * 250) + 3;
      ctx.fillStyle = "#7d9a4d";
      ctx.globalAlpha = 0.45;
      ctx.fillRect(x, y, 1 + Math.floor(rnd() * 2), 1);
      ctx.globalAlpha = 1;
    }
  } else if (kind === "soil") {
    for (let row = 12; row < 256; row += 22) {
      ctx.fillStyle = "rgba(46,28,17,0.42)";
      ctx.fillRect(0, row, 256, 2);
      ctx.fillStyle = "rgba(160,109,67,0.30)";
      ctx.fillRect(0, row + 2, 256, 1);
    }
  }
}

function makeGroundTexture(
  scene: Phaser.Scene,
  key: string,
  sourceKey: string,
  kind: GroundKind,
  seed: number,
) {
  const img = scene.textures.get(sourceKey).getSourceImage() as SourceImage;
  const inset = 10;
  const s = Math.min(img.width - inset * 2, img.height - inset * 2);
  const sx = Math.floor((img.width - s) / 2);
  const sy = Math.floor((img.height - s) / 2);

  makeTex(
    scene,
    key,
    256,
    256,
    (ctx, rnd) => {
      drawQuadrant(ctx, img, sx, sy, s, 0, 0, false, false);
      drawQuadrant(ctx, img, sx, sy, s, 128, 0, true, false);
      drawQuadrant(ctx, img, sx, sy, s, 0, 128, false, true);
      drawQuadrant(ctx, img, sx, sy, s, 128, 128, true, true);
      overlayGroundNoise(ctx, kind, rnd);
    },
    seed,
  );
}

function makeWetGround(scene: Phaser.Scene) {
  const soil = scene.textures.get("ground-soil").getSourceImage() as SourceImage;
  makeTex(
    scene,
    "ground-wet",
    256,
    256,
    (ctx, rnd) => {
      ctx.drawImage(soil, 0, 0);
      ctx.fillStyle = "rgba(31,54,63,0.34)";
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 90; i++) {
        ctx.fillStyle = rnd() < 0.5 ? "rgba(126,170,182,0.28)" : "rgba(24,42,48,0.28)";
        ctx.fillRect(Math.floor(rnd() * 252) + 2, Math.floor(rnd() * 252) + 2, 2 + Math.floor(rnd() * 4), 1);
      }
    },
    771,
  );
}

function makeTerrainTileset(scene: Phaser.Scene) {
  const cols = 8;
  const rows = 7;
  const sources: { key: string; start: number; count: number }[] = [
    { key: "ground-grass", start: T.GRASS, count: 8 },
    { key: "ground-dirt", start: T.DIRT, count: VARIANTS.dirt },
    { key: "ground-soil", start: T.SOIL, count: VARIANTS.soil },
    { key: "ground-wet", start: T.WET, count: VARIANTS.wet },
    { key: "ground-stone", start: T.STONE, count: VARIANTS.stone },
    { key: "ground-sand", start: T.SAND, count: VARIANTS.sand },
    { key: "ground-wood", start: T.WOOD, count: VARIANTS.wood },
  ];

  if (scene.textures.exists("terrain")) scene.textures.remove("terrain");
  const tex = scene.textures.createCanvas("terrain", cols * TILE, rows * TILE)!;
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, cols * TILE, rows * TILE);

  for (const source of sources) {
    const img = scene.textures.get(source.key).getSourceImage() as SourceImage;
    const rnd = mulberry32(1000 + source.start);
    for (let v = 0; v < source.count; v++) {
      const index = source.start + v;
      const col = index % cols;
      const row = Math.floor(index / cols);
      const sx = 4 + Math.floor(rnd() * (img.width - 42));
      const sy = 4 + Math.floor(rnd() * (img.height - 42));
      ctx.drawImage(img, sx, sy, TILE, TILE, col * TILE, row * TILE, TILE, TILE);
    }
  }
  tex.refresh();
}

/* ------------------------------------------------------------------ */
/* small effects                                                       */
/* ------------------------------------------------------------------ */

function makeGrassFringe(scene: Phaser.Scene, key: string, vertical: boolean) {
  const w = vertical ? 14 : TILE;
  const h = vertical ? TILE : 14;
  makeTex(
    scene,
    key,
    w,
    h,
    (ctx, rnd) => {
      const colors = ["#4b772d", "#5d8c35", "#6fa03e", "#84b44d"];
      const length = vertical ? h : w;
      for (let i = 0; i < length; i++) {
        const depth = 3 + Math.floor(rnd() * 4);
        ctx.fillStyle = colors[Math.floor(rnd() * colors.length)];
        if (vertical) ctx.fillRect(0, i, depth, 1);
        else ctx.fillRect(i, 0, 1, depth);

        if (rnd() < 0.7) {
          const blade = 2 + Math.floor(rnd() * 8);
          ctx.fillStyle = colors[1 + Math.floor(rnd() * 3)];
          if (vertical) ctx.fillRect(3, i, blade, 1);
          else ctx.fillRect(i, 3, 1, blade);
        }
        if (rnd() < 0.22) {
          ctx.fillStyle = rnd() < 0.75 ? "#8fbe55" : "#d7e8b4";
          if (vertical) ctx.fillRect(5, i, 2, 2);
          else ctx.fillRect(i, 5, 2, 2);
        }
      }
      // A few tiny blossoms tucked into the lip of the grass.
      for (let i = 0; i < 3; i++) {
        const p = 3 + Math.floor(rnd() * (length - 6));
        ctx.fillStyle = rnd() < 0.55 ? "#f4eccd" : "#e9d071";
        if (vertical) {
          ctx.fillRect(6 + Math.floor(rnd() * 3), p, 2, 2);
        } else {
          ctx.fillRect(p, 6 + Math.floor(rnd() * 3), 2, 2);
        }
      }
    },
    vertical ? 1201 : 1200,
  );
}

function drawSelector(ctx: Ctx) {
  const gold = "#f0c75e";
  const cream = "#fff3d6";
  ctx.fillStyle = "rgba(255,243,214,0.08)";
  ctx.fillRect(0, 0, TILE, TILE);
  const c = 10;
  ctx.fillStyle = gold;
  ctx.fillRect(0, 0, c, 2);
  ctx.fillRect(0, 0, 2, c);
  ctx.fillRect(TILE - c, 0, c, 2);
  ctx.fillRect(TILE - 2, 0, 2, c);
  ctx.fillRect(0, TILE - 2, c, 2);
  ctx.fillRect(0, TILE - c, 2, c);
  ctx.fillRect(TILE - c, TILE - 2, c, 2);
  ctx.fillRect(TILE - 2, TILE - c, 2, c);
  ctx.fillStyle = cream;
  ctx.fillRect(0, 0, 3, 1);
  ctx.fillRect(TILE - 3, TILE - 1, 3, 1);
}

function drawShadow(ctx: Ctx) {
  for (let ring = 0; ring < 9; ring++) {
    const alpha = 0.028 + ring * 0.006;
    ctx.fillStyle = `rgba(24,14,8,${alpha})`;
    const inset = ring * 2;
    ctx.beginPath();
    ctx.ellipse(32, 12, 30 - inset, 10 - inset / 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function buildTextures(scene: Phaser.Scene) {
  makeFarmerTex(scene, "player-down-0", "down", 0);
  makeFarmerTex(scene, "player-down-1", "down", 1);
  makeFarmerTex(scene, "player-up-0", "up", 0);
  makeFarmerTex(scene, "player-up-1", "up", 1);
  makeFarmerTex(scene, "player-right-0", "right", 0);
  makeFarmerTex(scene, "player-right-1", "right", 1);

  makeGroundTexture(scene, "ground-grass", "tile-02", "grass", 11);
  makeGroundTexture(scene, "ground-dirt", "tile-07", "dirt", 17);
  makeGroundTexture(scene, "ground-stone", "tile-13", "stone", 23);
  makeGroundTexture(scene, "ground-sand", "tile-09", "sand", 31);
  makeGroundTexture(scene, "ground-soil", "tile-32", "soil", 29);
  makeGroundTexture(scene, "ground-wood", "tile-31", "wood", 37);
  makeWetGround(scene);
  makeTerrainTileset(scene);
  makeGrassFringe(scene, "edge-h", false);
  makeGrassFringe(scene, "edge-v", true);

  makeTex(scene, "grass-shade", 112, 76, (ctx) => {
    const g = ctx.createRadialGradient(56, 38, 4, 56, 38, 56);
    g.addColorStop(0, "rgba(18,38,18,0.2)");
    g.addColorStop(0.72, "rgba(18,38,18,0.09)");
    g.addColorStop(1, "rgba(18,38,18,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 112, 76);
  }, 70);

  makeTex(scene, "selector", TILE, TILE, drawSelector);
  makeTex(scene, "shadow", 64, 24, drawShadow);
  makeTex(scene, "blank", 2, 2, (ctx) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 1, 1);
  });

  makeTex(
    scene,
    "smoke-puff",
    12,
    12,
    (ctx, rnd) => {
      for (let i = 0; i < 26; i++) {
        const x = 2 + Math.floor(rnd() * 8);
        const y = 2 + Math.floor(rnd() * 8);
        ctx.fillStyle = `rgba(238,232,216,${0.25 + rnd() * 0.5})`;
        ctx.fillRect(x, y, 1 + Math.floor(rnd() * 2), 1 + Math.floor(rnd() * 2));
      }
    },
    55,
  );

  makeTex(
    scene,
    "petal",
    4,
    4,
    (ctx) => {
      ctx.fillStyle = "#f4b8cc";
      ctx.fillRect(1, 0, 2, 1);
      ctx.fillRect(0, 1, 4, 2);
      ctx.fillStyle = "#f7d4e0";
      ctx.fillRect(1, 1, 2, 1);
    },
    61,
  );

  makeTex(
    scene,
    "butterfly-0",
    9,
    7,
    (ctx) => {
      ctx.fillStyle = "#3a2216";
      ctx.fillRect(4, 2, 1, 4);
      ctx.fillStyle = "#f1d77c";
      ctx.fillRect(1, 1, 3, 3);
      ctx.fillRect(5, 1, 3, 3);
      ctx.fillStyle = "#e8a838";
      ctx.fillRect(2, 2, 1, 1);
      ctx.fillRect(6, 2, 1, 1);
      ctx.fillStyle = "#fff3d6";
      ctx.fillRect(1, 1, 1, 1);
      ctx.fillRect(7, 1, 1, 1);
    },
    63,
  );

  makeTex(
    scene,
    "butterfly-1",
    9,
    7,
    (ctx) => {
      ctx.fillStyle = "#3a2216";
      ctx.fillRect(4, 2, 1, 4);
      ctx.fillStyle = "#f1d77c";
      ctx.fillRect(2, 0, 2, 2);
      ctx.fillRect(5, 0, 2, 2);
      ctx.fillRect(2, 4, 2, 2);
      ctx.fillRect(5, 4, 2, 2);
      ctx.fillStyle = "#fff3d6";
      ctx.fillRect(2, 1, 1, 1);
      ctx.fillRect(6, 1, 1, 1);
    },
    64,
  );

  makeTex(
    scene,
    "ripple",
    48,
    18,
    (ctx) => {
      ctx.strokeStyle = "rgba(214,244,255,0.65)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(24, 9, 22, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.28)";
      ctx.beginPath();
      ctx.ellipse(24, 9, 14, 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    },
    65,
  );

  makeTex(
    scene,
    "sparkle",
    5,
    5,
    (ctx) => {
      ctx.fillStyle = "#fff3d6";
      ctx.fillRect(2, 0, 1, 5);
      ctx.fillRect(0, 2, 5, 1);
    },
    66,
  );

  makeTex(
    scene,
    "rain",
    3,
    11,
    (ctx) => {
      ctx.fillStyle = "rgba(180,219,238,0.62)";
      ctx.fillRect(1, 0, 1, 7);
      ctx.fillStyle = "rgba(221,241,250,0.35)";
      ctx.fillRect(1, 1, 1, 3);
    },
    67,
  );

  makeTex(
    scene,
    "vignette",
    VIEW_W,
    VIEW_H,
    (ctx) => {
      const g = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 190, VIEW_W / 2, VIEW_H / 2, 760);
      g.addColorStop(0, "rgba(18,10,6,0)");
      g.addColorStop(0.62, "rgba(18,10,6,0.03)");
      g.addColorStop(1, "rgba(18,10,6,0.32)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    },
    68,
  );

  makeTex(
    scene,
    "shop-glow",
    64,
    26,
    (ctx) => {
      const g = ctx.createRadialGradient(32, 13, 1, 32, 13, 30);
      g.addColorStop(0, "rgba(255,222,132,0.5)");
      g.addColorStop(1, "rgba(255,190,90,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 26);
    },
    69,
  );
}
