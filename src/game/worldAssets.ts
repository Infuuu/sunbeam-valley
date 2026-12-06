/**
 * Runtime catalog for the Sunbeam Valley world art.
 *
 * The packs under /public/world are the only world-generation art used by the
 * game. Everything is native pixel art captured at its display size; the scene
 * applies one consistent scale to keep the farmhouse, trees and crops in
 * proportion with the 32 px world grid.
 */

export const TILE = 32;
export const MAP_W = 96;
export const MAP_H = 60;
export const WORLD_W = MAP_W * TILE;
export const WORLD_H = MAP_H * TILE;

export const VIEW_W = 960;
export const VIEW_H = 540;

const pad = (n: number) => String(n).padStart(2, "0");

export const tileKey = (n: number) => `tile-${pad(n)}`;
export const treeKey = (n: number) => `tree-${pad(n)}`;
export const houseKey = (n: number) => `house-${pad(n)}`;
export const floraKey = (n: number) => `flora-${String(n).padStart(3, "0")}`;
export const propKey = (n: number) => `prop-${pad(n)}`;

export interface WorldImage {
  key: string;
  path: string;
}

export const WORLD_IMAGES: WorldImage[] = [
  ...Array.from({ length: 32 }, (_, i) => ({
    key: tileKey(i + 1),
    path: `/world/tiles/tile_${pad(i + 1)}.png`,
  })),
  ...Array.from({ length: 41 }, (_, i) => ({
    key: houseKey(i + 1),
    path: `/world/houses/house_${pad(i + 1)}.png`,
  })),
  ...Array.from({ length: 17 }, (_, i) => ({
    key: treeKey(i + 1),
    path: `/world/trees/tree_${pad(i + 1)}.png`,
  })),
  ...Array.from({ length: 124 }, (_, i) => ({
    key: floraKey(i + 1),
    path: `/world/flora/flora_${String(i + 1).padStart(3, "0")}.png`,
  })),
  ...Array.from({ length: 16 }, (_, i) => ({
    key: propKey(i + 1),
    path: `/world/props/world_prop_${pad(i + 1)}.png`,
  })),
];

/** Natural display scales. Buildings are intentionally nearly native size. */
export const SCALE = {
  house: 0.9,
  tree: 0.58,
  bush: 0.5,
  flower: 0.46,
  crop: 0.52,
  prop: 0.55,
  fence: 0.46,
  rock: 0.42,
  mushroom: 0.34,
} as const;
