import type { StitchIconName } from "../art/stitchIcons";
import { CROPS, CROP_TYPES, seedItemId, type CropType } from "./crops";

export type ToolId = "hoe" | "axe" | "can" | "pickaxe" | "seeds" | "harvest";
export type ItemKind = "tool" | "seed" | "crop" | "material" | "product";

export interface ItemDef {
  id: string;
  name: string;
  kind: ItemKind;
  category: string;
  description: string;
  /** Inline pixel icon from the Stitch screens. */
  icon?: StitchIconName;
  /** Native sprite cut from the gameplay asset sheets. */
  sprite?: string;
  sell?: number;
  energy?: number;
  tool?: ToolId;
  seedCrop?: CropType;
}

const TOOL_ORDER = ["hoe", "axe", "can", "pickaxe"] as const;

export const TOOL_ITEMS: ItemDef[] = [
  {
    id: "hoe",
    name: "Copper Hoe",
    kind: "tool",
    category: "Farm Tool",
    description: "Tills fresh soil across your crop plots.",
    icon: "hoe",
    tool: "hoe",
  },
  {
    id: "axe",
    name: "Steel Axe",
    kind: "tool",
    category: "Farm Tool",
    description: "Chops fallen branches and timber.",
    icon: "axe",
    tool: "axe",
  },
  {
    id: "can",
    name: "Watering Can",
    kind: "tool",
    category: "Farm Tool",
    description: "Keeps thirsty spring sprouts hydrated.",
    icon: "can",
    tool: "can",
  },
  {
    id: "pickaxe",
    name: "Field Pickaxe",
    kind: "tool",
    category: "Farm Tool",
    description: "Breaks up stones and packed earth.",
    icon: "pickaxe",
    tool: "pickaxe",
  },
];

export const SEED_ITEMS: ItemDef[] = CROP_TYPES.map((crop) => {
  const def = CROPS[crop];
  return {
    id: seedItemId(crop),
    name: def.seedName,
    kind: "seed",
    category: "Seed Packet",
    description: `Plant in spring. Takes ${def.days} days to mature.`,
    icon: def.seedIcon,
    seedCrop: crop,
    energy: 0,
  };
});

export const CROP_ITEMS: ItemDef[] = CROP_TYPES.map((crop) => {
  const def = CROPS[crop];
  return {
    id: crop,
    name: def.name,
    kind: "crop",
    category: "Spring Crop",
    description: def.flavor,
    sprite: def.cropSprite,
    sell: def.sell,
    energy: def.energy,
  };
});

export const MATERIAL_ITEMS: ItemDef[] = [
  {
    id: "wood",
    name: "Oak Wood",
    kind: "material",
    category: "Material",
    description: "Sturdy oak timber for fences and barns.",
    icon: "wood",
    sell: 4,
  },
  {
    id: "stone",
    name: "River Stone",
    kind: "material",
    category: "Material",
    description: "Rough river stone for crafting paths.",
    icon: "stone",
    sell: 2,
  },
  {
    id: "egg",
    name: "Farm Egg",
    kind: "material",
    category: "Animal Product",
    description: "A warm speckled egg from your barnyard hens.",
    icon: "egg",
    sell: 65,
    energy: 20,
  },
];

export const PRODUCT_ITEMS: ItemDef[] = [
  {
    id: "jam",
    name: "Berry Jam",
    kind: "product",
    category: "Crafted Good",
    description: "A jar of sweet meadow berries. Sells well at market.",
    icon: "strawberry-big",
    sell: 260,
    energy: 30,
  },
  {
    id: "stew",
    name: "Harvest Stew",
    kind: "product",
    category: "Crafted Good",
    description: "A filling pot of pumpkin, tomato, and carrot.",
    icon: "golden-apple",
    sell: 420,
    energy: 60,
  },
];

export const ITEM_DEFS: Record<string, ItemDef> = Object.fromEntries(
  [...TOOL_ITEMS, ...SEED_ITEMS, ...CROP_ITEMS, ...MATERIAL_ITEMS, ...PRODUCT_ITEMS].map((i) => [i.id, i]),
);

export const ITEM_ORDER = [
  ...TOOL_ORDER,
  ...SEED_ITEMS.map((i) => i.id),
  ...CROP_ITEMS.map((i) => i.id),
  ...MATERIAL_ITEMS.map((i) => i.id),
  ...PRODUCT_ITEMS.map((i) => i.id),
];

export function getItem(id: string): ItemDef {
  return (
    ITEM_DEFS[id] ?? {
      id,
      name: id,
      kind: "material",
      category: "Curio",
      description: "A curious little thing from the farm.",
      icon: "stone",
    }
  );
}

export interface Recipe {
  id: string;
  name: string;
  blurb: string;
  icon: StitchIconName;
  cost: Record<string, number>;
  gives?: { id: string; n: number };
  restore?: number;
}

export const RECIPES: Recipe[] = [
  {
    id: "jam",
    name: "Berry Jam",
    blurb: "Three ripe strawberries simmered into a market-ready jar.",
    icon: "strawberry-big",
    cost: { strawberry: 3 },
    gives: { id: "jam", n: 1 },
  },
  {
    id: "stew",
    name: "Harvest Stew",
    blurb: "A hearty pot of pumpkin, tomato, and carrot for the whole farm.",
    icon: "golden-apple",
    cost: { pumpkin: 1, tomato: 1, carrot: 1 },
    gives: { id: "stew", n: 1 },
  },
  {
    id: "tonic",
    name: "Sunbeam Tonic",
    blurb: "A bright sunflower tonic that restores 35 energy right away.",
    icon: "sunflower",
    cost: { sunflower: 1, wood: 2 },
    restore: 35,
  },
];

export const ANIMALS = [
  { id: "clucky", name: "Clucky", kind: "White Hen", sprite: "/world/critters/hen-white.png", hearts: 4 },
  { id: "pepper", name: "Pepper", kind: "Brown Hen", sprite: "/world/critters/hen-brown.png", hearts: 3 },
  { id: "nugget", name: "Nugget", kind: "Spring Chick", sprite: "/world/critters/chick.png", hearts: 2 },
];

export const TOTAL_SLOTS = 24;
