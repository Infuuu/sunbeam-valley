import { create } from "zustand";
import type { StitchIconName } from "../art/stitchIcons";
import { CROPS, CROP_TYPES, seedItemId, type CropType } from "../data/crops";
import { getItem, RECIPES, type ToolId } from "../data/items";

export type { ToolId } from "../data/items";
export type Overlay = "shop" | "journal" | "pause" | null;
export type JournalTab = "backpack" | "crafting" | "animals" | "collections";

export interface HotbarSlot {
  id: ToolId | "wood" | null;
  label: string;
  key: string;
  icon?: StitchIconName;
}

/** Eight slots, matching the floating hotbar in the Stitch HUD screen. */
export const HOTBAR: HotbarSlot[] = [
  { id: "hoe", label: "Hoe", key: "1", icon: "hoe" },
  { id: "axe", label: "Axe", key: "2", icon: "axe" },
  { id: "can", label: "Watering Can", key: "3", icon: "can" },
  { id: "seeds", label: "Seeds", key: "4", icon: "seed-carrot" },
  { id: "harvest", label: "Harvest", key: "5", icon: "strawberry" },
  { id: "pickaxe", label: "Pickaxe", key: "6", icon: "pickaxe" },
  { id: "wood", label: "Oak Wood", key: "7", icon: "wood" },
  { id: null, label: "Empty", key: "8" },
];

export const INITIAL_GOLD = 1250;

const initialInventory = (): Record<string, number> => ({
  "seed-carrot": 8,
  "seed-strawberry": 7,
  "seed-sunflower": 6,
  "seed-pumpkin": 4,
  "seed-tomato": 5,
  carrot: 4,
  strawberry: 6,
  sunflower: 2,
  pumpkin: 1,
  tomato: 2,
  wood: 24,
  stone: 8,
  egg: 4,
});

const emptyHarvest = (): Record<CropType, number> =>
  Object.fromEntries(CROP_TYPES.map((c) => [c, 0])) as Record<CropType, number>;

export interface GameState {
  started: boolean;
  overlay: Overlay;
  journalTab: JournalTab;
  muted: boolean;

  day: number;
  season: string;
  weather: "sunny" | "rainy";
  /** minutes since midnight; 360 = 6:00 AM */
  time: number;
  stamina: number;
  maxStamina: number;
  hearts: number;
  gold: number;
  selected: number;
  selectedSeed: CropType;
  inventory: Record<string, number>;
  harvested: Record<CropType, number>;
  eggsCollectedDay: number;
  toast: string | null;
  toastId: number;

  setSelected: (i: number) => void;
  setSelectedSeed: (crop: CropType) => void;
  setTime: (t: number) => void;
  nextDay: () => void;
  spendStamina: (n: number) => boolean;
  restoreStamina: (n: number) => void;
  addItem: (id: string, n?: number) => void;
  removeItem: (id: string, n?: number) => boolean;
  hasItems: (cost: Record<string, number>) => boolean;
  buySeed: (crop: CropType) => boolean;
  sellItem: (id: string, n?: number) => number;
  craft: (recipeId: string) => { ok: boolean; message: string };
  recordHarvest: (crop: CropType) => void;
  collectEggs: () => number;

  startGame: () => void;
  newGame: () => void;
  quitToTitle: () => void;
  openOverlay: (overlay: Exclude<Overlay, null>) => void;
  closeOverlay: () => void;
  toggleOverlay: (overlay: Exclude<Overlay, null>) => void;
  setJournalTab: (tab: JournalTab) => void;
  toggleMuted: () => void;
  say: (msg: string) => void;
  clearToast: () => void;
}

let toastCounter = 0;

export const useGame = create<GameState>((set, get) => ({
  started: false,
  overlay: null,
  journalTab: "backpack",
  muted: false,

  day: 4,
  season: "Spring",
  weather: "sunny",
  time: 6 * 60 + 20,
  stamina: 100,
  maxStamina: 100,
  hearts: 4,
  gold: INITIAL_GOLD,
  selected: 0,
  selectedSeed: "strawberry",
  inventory: initialInventory(),
  harvested: emptyHarvest(),
  eggsCollectedDay: 0,
  toast: null,
  toastId: 0,

  setSelected: (i) => set({ selected: Math.max(0, Math.min(HOTBAR.length - 1, i)) }),

  setSelectedSeed: (crop) => set({ selectedSeed: crop, selected: 3 }),

  setTime: (t) => {
    if (t >= 26 * 60) {
      get().nextDay();
      return;
    }
    set({ time: t });
  },

  nextDay: () =>
    set((s) => ({
      day: s.day + 1,
      time: 6 * 60,
      stamina: s.maxStamina,
      weather: Math.random() < 0.18 ? "rainy" : "sunny",
      toast: "A new day on the farm.",
      toastId: ++toastCounter,
    })),

  spendStamina: (n) => {
    const { stamina } = get();
    if (stamina < n) {
      get().say("Too tired. Press N to sleep.");
      return false;
    }
    set({ stamina: Math.max(0, stamina - n) });
    return true;
  },

  restoreStamina: (n) => set((s) => ({ stamina: Math.min(s.maxStamina, s.stamina + n) })),

  addItem: (id, n = 1) =>
    set((s) => ({ inventory: { ...s.inventory, [id]: (s.inventory[id] ?? 0) + n } })),

  removeItem: (id, n = 1) => {
    const have = get().inventory[id] ?? 0;
    if (have < n) return false;
    set((s) => ({ inventory: { ...s.inventory, [id]: have - n } }));
    return true;
  },

  hasItems: (cost) => {
    const { inventory } = get();
    return Object.entries(cost).every(([id, n]) => (inventory[id] ?? 0) >= n);
  },

  buySeed: (crop) => {
    const def = CROPS[crop];
    const { gold, inventory } = get();
    if (gold < def.seedPrice) return false;
    const id = seedItemId(crop);
    set({
      gold: gold - def.seedPrice,
      inventory: { ...inventory, [id]: (inventory[id] ?? 0) + 1 },
    });
    return true;
  },

  sellItem: (id, n = 1) => {
    const def = getItem(id);
    const have = get().inventory[id] ?? 0;
    const count = Math.min(n, have);
    if (!def.sell || count <= 0) return 0;
    const { gold, inventory } = get();
    set({
      gold: gold + def.sell * count,
      inventory: { ...inventory, [id]: have - count },
    });
    return def.sell * count;
  },

  craft: (recipeId) => {
    const recipe = RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return { ok: false, message: "That recipe is not in your journal yet." };
    if (!get().hasItems(recipe.cost)) {
      return { ok: false, message: "You are missing a few ingredients." };
    }
    const { inventory } = get();
    const next = { ...inventory };
    for (const [id, n] of Object.entries(recipe.cost)) next[id] = (next[id] ?? 0) - n;
    if (recipe.gives) next[recipe.gives.id] = (next[recipe.gives.id] ?? 0) + recipe.gives.n;
    set({ inventory: next });
    if (recipe.restore) get().restoreStamina(recipe.restore);
    return {
      ok: true,
      message: recipe.gives
        ? `Crafted ${recipe.gives.n} ${getItem(recipe.gives.id).name}.`
        : `${recipe.name} restores ${recipe.restore} energy.`,
    };
  },

  recordHarvest: (crop) =>
    set((s) => ({ harvested: { ...s.harvested, [crop]: (s.harvested[crop] ?? 0) + 1 } })),

  collectEggs: () => {
    const { day, eggsCollectedDay } = get();
    if (eggsCollectedDay === day) return 0;
    set((s) => ({
      eggsCollectedDay: day,
      inventory: { ...s.inventory, egg: (s.inventory.egg ?? 0) + 2 },
    }));
    return 2;
  },

  startGame: () =>
    set({
      started: true,
      overlay: null,
      toast: "Good morning! Press B for the market, Tab for your journal.",
      toastId: ++toastCounter,
    }),

  newGame: () =>
    set({
      started: true,
      overlay: null,
      journalTab: "backpack",
      day: 4,
      season: "Spring",
      weather: "sunny",
      time: 6 * 60 + 20,
      stamina: 100,
      hearts: 4,
      gold: INITIAL_GOLD,
      selected: 0,
      selectedSeed: "strawberry",
      inventory: initialInventory(),
      harvested: emptyHarvest(),
      eggsCollectedDay: 0,
      toast: "A fresh start at Sunbeam Valley.",
      toastId: ++toastCounter,
    }),

  quitToTitle: () => set({ started: false, overlay: null, selected: 0 }),

  openOverlay: (overlay) => set({ overlay }),
  closeOverlay: () => set({ overlay: null }),
  toggleOverlay: (overlay) => set((s) => ({ overlay: s.overlay === overlay ? null : overlay })),
  setJournalTab: (tab) => set({ journalTab: tab }),
  toggleMuted: () => set((s) => ({ muted: !s.muted })),

  say: (msg) => set({ toast: msg, toastId: ++toastCounter }),
  clearToast: () => set({ toast: null }),
}));

export const formatTime = (minutes: number) => {
  const m = ((minutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(m / 60);
  const min = m % 60;
  const suffix = h24 >= 12 ? "PM" : "AM";
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${min.toString().padStart(2, "0")} ${suffix}`;
};

export const formatGold = (n: number) => n.toLocaleString("en-US");

/** Number of distinct crops harvested, used by the collections tab. */
export const collectionCount = (harvested: Record<CropType, number>) =>
  CROP_TYPES.filter((c) => (harvested[c] ?? 0) > 0).length;
