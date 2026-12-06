export type CropType = "carrot" | "strawberry" | "sunflower" | "pumpkin" | "tomato";

export interface CropDef {
  name: string;
  seedName: string;
  seedPrice: number;
  sell: number;
  energy: number;
  days: number;
  blurb: string;
  flavor: string;
  seedIcon: "seed-carrot" | "seed-strawberry" | "seed-sunflower" | "seed-pumpkin" | "seed-tomato";
  /** Harvest sprite from the new world packs, used by item cards and the journal. */
  cropSprite: string;
}

export interface CropStageArt {
  sprite: string;
  scale: number;
}

/**
 * Four visual growth stages drawn from the new pack.
 * A few crops do not have dedicated stage art, so their mid stage reuses the
 * mature sprite at a smaller display scale.
 */
export const CROP_STAGE_ART: Record<CropType, [CropStageArt, CropStageArt, CropStageArt, CropStageArt]> = {
  carrot: [
    { sprite: "/world/flora/flora_027.png", scale: 0.36 },
    { sprite: "/world/flora/flora_028.png", scale: 0.4 },
    { sprite: "/world/flora/flora_032.png", scale: 0.42 },
    { sprite: "/world/flora/flora_004.png", scale: 0.44 },
  ],
  strawberry: [
    { sprite: "/world/flora/flora_027.png", scale: 0.34 },
    { sprite: "/world/flora/flora_030.png", scale: 0.38 },
    { sprite: "/world/flora/flora_113.png", scale: 0.3 },
    { sprite: "/world/flora/flora_113.png", scale: 0.4 },
  ],
  sunflower: [
    { sprite: "/world/flora/flora_027.png", scale: 0.36 },
    { sprite: "/world/flora/flora_028.png", scale: 0.4 },
    { sprite: "/world/flora/flora_029.png", scale: 0.38 },
    { sprite: "/world/flora/flora_059.png", scale: 0.48 },
  ],
  pumpkin: [
    { sprite: "/world/flora/flora_027.png", scale: 0.36 },
    { sprite: "/world/flora/flora_028.png", scale: 0.4 },
    { sprite: "/world/flora/flora_033.png", scale: 0.34 },
    { sprite: "/world/flora/flora_033.png", scale: 0.46 },
  ],
  tomato: [
    { sprite: "/world/flora/flora_027.png", scale: 0.36 },
    { sprite: "/world/flora/flora_028.png", scale: 0.4 },
    { sprite: "/world/flora/flora_011.png", scale: 0.34 },
    { sprite: "/world/flora/flora_011.png", scale: 0.44 },
  ],
};

export const CROPS: Record<CropType, CropDef> = {
  carrot: {
    name: "Ripe Carrot",
    seedName: "Carrot Seeds",
    seedPrice: 30,
    sell: 45,
    energy: 15,
    days: 3,
    blurb: "Crisp root veggie",
    flavor: "Firm, sweet, and pulled fresh from the soil.",
    seedIcon: "seed-carrot",
    cropSprite: "/world/flora/flora_004.png",
  },
  strawberry: {
    name: "Ripe Strawberry",
    seedName: "Strawberry Seeds",
    seedPrice: 80,
    sell: 120,
    energy: 25,
    days: 4,
    blurb: "Sweet spring berry",
    flavor: "Sweet, juicy, and smells like a warm meadow.",
    seedIcon: "seed-strawberry",
    cropSprite: "/world/flora/flora_113.png",
  },
  sunflower: {
    name: "Sunflower",
    seedName: "Sunflower Seeds",
    seedPrice: 60,
    sell: 90,
    energy: 10,
    days: 5,
    blurb: "Bright meadow bloom",
    flavor: "It turns its face to follow the afternoon sun.",
    seedIcon: "seed-sunflower",
    cropSprite: "/world/flora/flora_059.png",
  },
  pumpkin: {
    name: "Prize Pumpkin",
    seedName: "Pumpkin Seeds",
    seedPrice: 100,
    sell: 160,
    energy: 20,
    days: 6,
    blurb: "Prized harvest crop",
    flavor: "Heavy, round, and the colour of a harvest bonfire.",
    seedIcon: "seed-pumpkin",
    cropSprite: "/world/flora/flora_033.png",
  },
  tomato: {
    name: "Sun Tomato",
    seedName: "Tomato Seeds",
    seedPrice: 50,
    sell: 80,
    energy: 12,
    days: 4,
    blurb: "Juicy vine crop",
    flavor: "Warm from the vine, with a bright little tang.",
    seedIcon: "seed-tomato",
    cropSprite: "/world/flora/flora_011.png",
  },
};

export const CROP_TYPES = Object.keys(CROPS) as CropType[];

/** Shop order matches the Stitch market screen. */
export const SHOP_CROPS: CropType[] = ["strawberry", "pumpkin", "sunflower", "carrot", "tomato"];

export const seedItemId = (crop: CropType) => `seed-${crop}`;

export function cropFromSeed(itemId: string): CropType | null {
  if (!itemId.startsWith("seed-")) return null;
  const crop = itemId.slice(5) as CropType;
  return crop in CROPS ? crop : null;
}
