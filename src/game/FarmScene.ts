import Phaser from "phaser";
import {
  CROPS,
  CROP_STAGE_ART,
  CROP_TYPES,
  seedItemId,
  type CropType,
} from "../data/crops";
import { HOTBAR, useGame } from "../state/store";
import {
  buildTextures,
  cropStageKey,
  isGrassTile,
  isSoilTile,
  isTillableTile,
  isWetTile,
  mulberry32,
  T,
  VARIANTS,
} from "./textures";
import {
  floraKey,
  houseKey,
  MAP_H,
  MAP_W,
  propKey,
  TILE,
  treeKey,
  VIEW_H,
  VIEW_W,
  WORLD_H,
  WORLD_IMAGES,
  WORLD_W,
} from "./worldAssets";

interface Crop {
  x: number;
  y: number;
  type: CropType;
  stage: number;
  watered: boolean;
  sprite: Phaser.GameObjects.Image;
}

interface Tree {
  tx: number;
  ty: number;
  sprite: Phaser.GameObjects.Image;
  body: Phaser.Physics.Arcade.Sprite;
  hits: number;
}

interface Critter {
  sprite: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
}

interface SpriteOptions {
  note?: string;
  block?: { w: number; h: number };
  shadow?: boolean;
}

const RANGE = 3.2;

export class FarmScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private playerShadow!: Phaser.GameObjects.Image;
  private terrain!: Phaser.Tilemaps.TilemapLayer;
  private obstacles!: Phaser.Physics.Arcade.StaticGroup;
  private crops = new Map<string, Crop>();
  private trees = new Map<string, Tree>();
  private critters: Critter[] = [];
  private butterflies: Phaser.GameObjects.Image[] = [];
  private selector!: Phaser.GameObjects.Image;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys!: Record<"W" | "A" | "S" | "D", Phaser.Input.Keyboard.Key>;
  private walkClock = 0;
  private frame = 0;
  private facing: "down" | "up" | "left" | "right" = "down";
  private sleeping = false;
  private unsubscribe?: () => void;
  private occupied = new Set<string>();
  private rainDrops: Phaser.GameObjects.Image[] = [];
  private rainTint?: Phaser.GameObjects.Rectangle;

  constructor() {
    super("farm");
  }

  preload() {
    for (const image of WORLD_IMAGES) {
      this.load.image(image.key, image.path);
    }
    for (const type of CROP_TYPES) {
      CROP_STAGE_ART[type].forEach((art, stage) => {
        this.load.image(cropStageKey(type, stage), art.sprite);
      });
    }
    this.load.image("critter-hen-white", "/world/critters/hen-white.png");
    this.load.image("critter-hen-brown", "/world/critters/hen-brown.png");
    this.load.image("critter-chick", "/world/critters/chick.png");
  }

  create() {
    buildTextures(this);
    this.cameras.main.setBackgroundColor("#20351f");

    const map = this.make.tilemap({
      data: this.buildMap(),
      tileWidth: TILE,
      tileHeight: TILE,
    });
    const tileset = map.addTilesetImage("terrain", "terrain", TILE, TILE, 0, 0)!;
    this.terrain = map.createLayer(0, tileset, 0, 0)!;
    this.terrain.setDepth(-1000);
    this.addTerrainFringes();

    this.obstacles = this.physics.add.staticGroup();
    this.buildWorld();
    this.spawnPlayer();

    const cam = this.cameras.main;
    cam.setBounds(0, 0, WORLD_W, WORLD_H);
    cam.setZoom(1);
    cam.startFollow(this.player, true, 0.13, 0.13);
    cam.setDeadzone(110, 70);
    cam.setRoundPixels(true);

    this.selector = this.add
      .image(0, 0, "selector")
      .setOrigin(0, 0)
      .setDepth(9000)
      .setVisible(false);

    this.cursors = this.input.keyboard!.createCursorKeys();
    this.keys = this.input.keyboard!.addKeys("W,A,S,D") as Record<
      "W" | "A" | "S" | "D",
      Phaser.Input.Keyboard.Key
    >;

    this.input.on("pointermove", (p: Phaser.Input.Pointer) => this.moveSelector(p));
    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => this.clickTile(p));
    this.input.keyboard!.on("keydown-E", () => this.useFacingTile());
    this.input.keyboard!.on("keydown-SPACE", () => this.useFacingTile());
    this.input.keyboard!.on("keydown-N", () => this.sleep());

    this.add
      .image(0, 0, "vignette")
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(8500);

    this.time.addEvent({ delay: 7000, loop: true, callback: () => this.tickTime() });
    this.time.addEvent({ delay: 950, loop: true, callback: () => this.puffChimney() });

    this.setRain(useGame.getState().weather === "rainy");

    this.unsubscribe = useGame.subscribe((state, prev) => {
      if (state.started !== prev.started || state.overlay !== prev.overlay) {
        this.syncPause();
      }
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubscribe?.();
      this.input.keyboard?.removeAllListeners();
    });

    this.syncPause();
    cam.fadeIn(600, 0, 0, 0);
  }

  private syncPause() {
    const { started, overlay } = useGame.getState();
    const blocked = !started || Boolean(overlay);
    if (blocked) {
      this.physics.pause();
      this.player?.setVelocity(0, 0);
      this.selector?.setVisible(false);
    } else {
      this.physics.resume();
    }
  }

  /* ---------------------------------------------------------------- */
  /* terrain                                                           */
  /* ---------------------------------------------------------------- */

  private buildMap(): number[][] {
    const rnd = mulberry32(0xc02f_f00d);
    const data: number[][] = [];
    for (let y = 0; y < MAP_H; y++) {
      const row: number[] = [];
      for (let x = 0; x < MAP_W; x++) row.push(T.GRASS + Math.floor(rnd() * 4));
      data.push(row);
    }

    const set = (x: number, y: number, index: number) => {
      if (x >= 0 && y >= 0 && x < MAP_W && y < MAP_H) data[y][x] = index;
    };
    const plainGrass = () => T.GRASS + Math.floor(rnd() * 4);
    const pick = (base: number, count: number) => base + Math.floor(rnd() * count);

    const rect = (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      base: number,
      count: number,
      chance = 1,
    ) => {
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          if (rnd() <= chance) set(x, y, pick(base, count));
        }
      }
    };

    const ellipse = (
      cx: number,
      cy: number,
      rx: number,
      ry: number,
      base: number,
      count: number,
      chance = 1,
    ) => {
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
        for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
          const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
          if (d <= 1 && rnd() <= chance) set(x, y, pick(base, count));
        }
      }
    };

    const fringeRect = (x0: number, y0: number, x1: number, y1: number, chance: number) => {
      for (let x = x0; x <= x1; x++) {
        if (rnd() < chance) set(x, y0, plainGrass());
        if (rnd() < chance) set(x, y1, plainGrass());
      }
      for (let y = y0; y <= y1; y++) {
        if (rnd() < chance) set(x0, y, plainGrass());
        if (rnd() < chance) set(x1, y, plainGrass());
      }
    };

    // Flowering meadow patches under the wilder parts of the valley.
    const meadows: [number, number, number, number][] = [
      [16, 11, 7, 4],
      [47, 8, 10, 5],
      [20, 50, 13, 7],
      [54, 45, 10, 5],
      [87, 14, 8, 5],
      [5, 35, 4, 6],
      [61, 27, 4, 3],
      [38, 52, 9, 4],
      [76, 48, 9, 4],
      [68, 8, 7, 4],
      [34, 27, 4, 3],
    ];
    for (const [cx, cy, rx, ry] of meadows) {
      for (let y = cy - ry; y <= cy + ry; y++) {
        for (let x = cx - rx; x <= cx + rx; x++) {
          const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
          if (d <= 1 && rnd() < 0.58) set(x, y, T.GRASS + 4 + Math.floor(rnd() * 4));
        }
      }
    }

    // Paths and farm yards.
    rect(5, 35, 67, 37, T.DIRT, VARIANTS.dirt);
    rect(29, 18, 31, 37, T.DIRT, VARIANTS.dirt);
    rect(23, 29, 31, 30, T.DIRT, VARIANTS.dirt);
    rect(24, 30, 26, 46, T.DIRT, VARIANTS.dirt);
    rect(10, 18, 30, 19, T.DIRT, VARIANTS.dirt);
    rect(57, 14, 59, 36, T.DIRT, VARIANTS.dirt);
    rect(69, 39, 71, 47, T.DIRT, VARIANTS.dirt);
    ellipse(30, 19.2, 8.6, 4.8, T.DIRT, VARIANTS.dirt);
    ellipse(57, 15, 6.4, 4.2, T.DIRT, VARIANTS.dirt);
    ellipse(30, 46.2, 5.2, 3.6, T.DIRT, VARIANTS.dirt);

    // The village square.
    ellipse(78.5, 34.5, 13.2, 6.8, T.STONE, VARIANTS.stone);
    rect(62, 34, 92, 38, T.STONE, VARIANTS.stone);

    // Tilled crop strips with grassy aisles.
    for (const bedY of [25, 28, 31]) {
      rect(14, bedY, 22, bedY + 1, T.SOIL, VARIANTS.soil, 1);
    }

    // Worn edges, so paths do not look ruler-straight.
    fringeRect(5, 35, 67, 37, 0.1);
    fringeRect(29, 18, 31, 37, 0.09);
    fringeRect(23, 29, 31, 30, 0.08);
    fringeRect(24, 30, 26, 46, 0.08);
    fringeRect(10, 18, 30, 19, 0.1);
    fringeRect(57, 14, 59, 36, 0.1);
    fringeRect(62, 34, 92, 38, 0.08);
    fringeRect(69, 39, 71, 47, 0.14);

    // Mulch rings under the orchard trees.
    for (const [tx, ty] of [
      [11.5, 9.4],
      [15.2, 8.2],
      [19, 9.3],
      [13.4, 13.4],
      [18.6, 13.6],
      [22.6, 11.2],
    ]) {
      for (let y = Math.floor(ty) - 1; y <= Math.floor(ty) + 1; y++) {
        for (let x = Math.floor(tx) - 1; x <= Math.floor(tx) + 1; x++) {
          if (rnd() < 0.8) set(x, y, pick(T.WOOD, VARIANTS.wood));
        }
      }
    }

    // A cobbled footpath from the farmhouse door down to the lane.
    for (let y = 19; y <= 35; y++) {
      if (rnd() < 0.16) continue;
      set(30, y, pick(T.STONE, VARIANTS.stone));
      if (rnd() < 0.3) set(29 + (rnd() < 0.5 ? 0 : 2), y, pick(T.STONE, VARIANTS.stone));
    }

    // Soft grass scallops around the village square.
    for (let i = 0; i < 190; i++) {
      const a = rnd() * Math.PI * 2;
      const rr = 0.84 + rnd() * 0.32;
      const x = Math.round(78.5 + Math.cos(a) * 13.2 * rr);
      const y = Math.round(34.5 + Math.sin(a) * 6.8 * rr);
      if (rnd() < 0.52) set(x, y, plainGrass());
    }

    return data;
  }

  /**
   * A soft lip of grass along every path, plaza and tilled bed. This hides the
   * square tile seams and makes the ground read like a painted map.
   */
  private addTerrainFringes() {
    const grassAt = (x: number, y: number) => {
      const tile = this.terrain.getTileAt(x, y);
      return Boolean(tile && isGrassTile(tile.index));
    };
    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        const tile = this.terrain.getTileAt(x, y);
        if (!tile || isGrassTile(tile.index)) continue;
        const px = x * TILE;
        const py = y * TILE;

        if (grassAt(x, y - 1)) {
          this.add.image(px, py, "edge-h").setOrigin(0, 0).setDepth(-900);
        }
        if (grassAt(x, y + 1)) {
          this.add
            .image(px, py + TILE - 14, "edge-h")
            .setOrigin(0, 0)
            .setFlipY(true)
            .setDepth(-900);
        }
        if (grassAt(x - 1, y)) {
          this.add.image(px, py, "edge-v").setOrigin(0, 0).setDepth(-900);
        }
        if (grassAt(x + 1, y)) {
          this.add
            .image(px + TILE - 14, py, "edge-v")
            .setOrigin(0, 0)
            .setFlipX(true)
            .setDepth(-900);
        }
      }
    }
  }

  /* ---------------------------------------------------------------- */
  /* world construction                                                */
  /* ---------------------------------------------------------------- */

  private block(x: number, y: number, w: number, h: number) {
    const body = this.obstacles.create(x, y, "blank") as Phaser.Physics.Arcade.Sprite;
    body.setVisible(false);
    body.setDisplaySize(w, h);
    body.refreshBody();
    return body;
  }

  private markOccupied(cx: number, baseY: number, width: number, height: number) {
    const x0 = Math.floor((cx - width / 2) / TILE);
    const x1 = Math.floor((cx + width / 2) / TILE);
    const y0 = Math.floor((baseY - height) / TILE);
    const y1 = Math.floor(baseY / TILE);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) this.occupied.add(`${x},${y}`);
    }
  }

  private addNote(image: Phaser.GameObjects.Image, note: string) {
    image.setInteractive({ useHandCursor: true });
    image.on(
      "pointerdown",
      (
        _pointer: Phaser.Input.Pointer,
        _localX: number,
        _localY: number,
        event: Phaser.Types.Input.EventData,
      ) => {
        event.stopPropagation();
        if (this.blocked()) return;
        useGame.getState().say(note);
      },
    );
  }

  private addSprite(key: string, tx: number, ty: number, scale: number, options: SpriteOptions = {}) {
    const x = tx * TILE;
    const y = ty * TILE;
    if (options.shadow) {
      this.add
        .image(x, y - 2, "shadow")
        .setDisplaySize(scale * 92, scale * 30)
        .setAlpha(0.3)
        .setDepth(y - 2);
    }
    const image = this.add.image(x, y, key).setOrigin(0.5, 1).setScale(scale);
    image.setDepth(y);
    if (options.block) {
      this.block(x, y - options.block.h / 2 - 2, options.block.w, options.block.h);
      this.markOccupied(x, y, options.block.w + 14, options.block.h + 14);
    }
    if (options.note) this.addNote(image, options.note);
    return image;
  }

  private addBuilding(
    n: number,
    tx: number,
    ty: number,
    scale: number,
    blockW: number,
    blockH: number,
    note: string,
  ) {
    const x = tx * TILE;
    const y = ty * TILE;
    const image = this.add.image(x, y, houseKey(n)).setOrigin(0.5, 1).setScale(scale);
    image.setDepth(y);
    this.add
      .image(x, y - 3, "shadow")
      .setDisplaySize(blockW * 1.3, blockH * 1.15)
      .setAlpha(0.33)
      .setDepth(y - 2);
    this.block(x, y - blockH / 2 - 2, blockW, blockH);
    this.markOccupied(x, y, image.displayWidth * 0.86, image.displayHeight * 0.92);
    this.addNote(image, note);
    return image;
  }

  private addTree(tx: number, ty: number, n: number, scale: number) {
    const x = tx * TILE;
    const y = ty * TILE;
    this.add
      .image(x, y - 2, "shadow")
      .setDisplaySize(scale * 96, scale * 30)
      .setAlpha(0.24)
      .setDepth(y - 2);
    const sprite = this.add.image(x, y, treeKey(n)).setOrigin(0.5, 1).setScale(scale);
    sprite.setDepth(y);
    const body = this.block(x, y - 7, Math.max(18, 26 * scale), 14);
    const key = `${Math.floor(tx)},${Math.floor(ty)}`;
    this.trees.set(key, { tx: Math.floor(tx), ty: Math.floor(ty), sprite, body, hits: 0 });
    this.occupied.add(`${Math.floor(tx)},${Math.floor(ty)}`);
    return sprite;
  }

  private addFlora(n: number, tx: number, ty: number, scale: number, options?: SpriteOptions) {
    return this.addSprite(floraKey(n), tx, ty, scale, options);
  }

  private addProp(n: number, tx: number, ty: number, scale: number, options?: SpriteOptions) {
    return this.addSprite(propKey(n), tx, ty, scale, options);
  }

  private buildWorld() {
    // Farmstead.
    const house = this.addBuilding(
      1,
      30.5,
      18.8,
      0.94,
      152,
      42,
      "Your farmhouse. Press N to tuck in for the night.",
    );
    this.addBuilding(
      26,
      45,
      20.6,
      0.82,
      184,
      44,
      "The barn smells of sweet hay and warm feathers.",
    );
    this.addBuilding(
      41,
      39,
      27.2,
      0.82,
      204,
      34,
      "Seedlings bask in the greenhouse glass.",
    );
    this.addBuilding(
      20,
      57,
      15.6,
      0.84,
      148,
      38,
      "The old windmill turns lazy circles over the hay field.",
    );
    this.addBuilding(
      27,
      65.4,
      33.2,
      0.68,
      104,
      34,
      "The Sunbeam Atelier. Easels and half-finished valley views.",
    );
    this.addBuilding(
      23,
      71.5,
      33.6,
      0.95,
      136,
      40,
      "Sunbeam Market — produce in, coin out. Press B to browse.",
    );
    this.addBuilding(
      35,
      83,
      34,
      0.9,
      190,
      36,
      "The cherry cottage. Someone is baking something lovely.",
    );
    this.addBuilding(
      4,
      90,
      36.8,
      0.8,
      122,
      32,
      "A tidy village cottage with green shutters.",
    );
    this.addBuilding(
      30,
      70,
      48.6,
      0.62,
      98,
      32,
      "A mushroom cottage. The chimney smells of moss and cinnamon.",
    );

    // A friendly little market light.
    this.add
      .image(71.5 * TILE, 33.95 * TILE, "shop-glow")
      .setDepth(1090)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.8);

    // Shop counter zone.
    const shopZone = this.add
      .zone(71.5 * TILE, 34.25 * TILE, 152, 64)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    shopZone.on(
      "pointerdown",
      (
        _pointer: Phaser.Input.Pointer,
        _localX: number,
        _localY: number,
        event: Phaser.Types.Input.EventData,
      ) => {
        event.stopPropagation();
        if (this.blocked()) return;
        useGame.getState().openOverlay("shop");
      },
    );

    // Orchard.
    const orchard: [number, number, number, number][] = [
      [11.5, 9.4, 8, 0.63],
      [15.2, 8.2, 16, 0.6],
      [19, 9.3, 9, 0.62],
      [13.4, 13.4, 10, 0.58],
      [18.6, 13.6, 8, 0.6],
      [22.6, 11.2, 16, 0.58],
      [8.8, 14.2, 13, 0.56],
    ];
    for (const [tx, ty, n, scale] of orchard) this.addTree(tx, ty, n, scale);

    // Village and landmarks.
    const landmarks: [number, number, number, number][] = [
      [78.3, 33.2, 9, 0.68],
      [87.4, 35.6, 8, 0.58],
      [93, 30, 16, 0.55],
      [57, 9.8, 13, 0.66],
      [63.5, 12, 3, 0.6],
      [65, 22, 5, 0.62],
      [52, 27, 1, 0.56],
      [63, 29.5, 2, 0.54],
      [66.2, 18.5, 11, 0.58],
      [43, 33, 1, 0.58],
    ];
    for (const [tx, ty, n, scale] of landmarks) this.addTree(tx, ty, n, scale);

    // Pond-side willows and shade trees.
    const pondTrees: [number, number, number, number][] = [
      [10.5, 41.5, 11, 0.72],
      [25.2, 43.5, 11, 0.66],
      [7, 48, 13, 0.62],
      [28.5, 50, 2, 0.58],
      [14, 53.5, 11, 0.55],
      [33.5, 40.5, 1, 0.56],
    ];
    for (const [tx, ty, n, scale] of pondTrees) this.addTree(tx, ty, n, scale);

    // Wild boundary forest.
    const boundary: [number, number, number, number][] = [
      [3, 2, 1, 0.6],
      [8, 2, 2, 0.58],
      [13, 1, 5, 0.58],
      [18, 3, 13, 0.6],
      [24, 2, 3, 0.55],
      [30, 2, 5, 0.6],
      [37, 2, 5, 0.58],
      [43, 1, 1, 0.58],
      [49, 3, 13, 0.6],
      [65, 2, 5, 0.55],
      [72, 1, 2, 0.58],
      [79, 3, 1, 0.6],
      [85, 1, 16, 0.58],
      [91, 3, 13, 0.6],
      [2, 8, 5, 0.56],
      [2, 15, 1, 0.58],
      [3, 22, 13, 0.6],
      [2, 30, 2, 0.56],
      [3, 44, 5, 0.58],
      [2, 51, 16, 0.56],
      [93, 8, 5, 0.58],
      [94, 16, 1, 0.6],
      [93, 23, 3, 0.56],
      [95, 44, 5, 0.58],
      [93, 51, 16, 0.56],
      [6, 56, 1, 0.6],
      [12, 57, 3, 0.56],
      [18, 56, 5, 0.6],
      [25, 58, 2, 0.55],
      [33, 57, 13, 0.6],
      [40, 56, 5, 0.58],
      [47, 58, 1, 0.58],
      [54, 57, 16, 0.56],
      [61, 56, 3, 0.6],
      [69, 58, 9, 0.56],
      [76, 57, 1, 0.58],
      [83, 56, 13, 0.6],
      [89, 58, 2, 0.55],
    ];
    for (const [tx, ty, n, scale] of boundary) this.addTree(tx, ty, n, scale);

    // Wilder groves between the farm, pond and village.
    const groves: [number, number, number, number][] = [
      [33.5, 49.5, 1, 0.6],
      [36.5, 51.4, 3, 0.58],
      [39.2, 49.2, 11, 0.6],
      [42.2, 51.2, 13, 0.6],
      [35.2, 54.2, 5, 0.55],
      [40.2, 54.8, 1, 0.58],
      [45.4, 52.2, 16, 0.56],
      [3.8, 53.2, 5, 0.6],
      [7.2, 55.0, 1, 0.55],
      [10.2, 52.2, 13, 0.6],
      [13.2, 56.4, 3, 0.55],
      [91.2, 41.4, 5, 0.58],
      [93.4, 46.2, 1, 0.55],
      [91.4, 50.6, 13, 0.58],
      [75.2, 28.2, 7, 0.56],
      [79.2, 28.4, 5, 0.54],
      [85.4, 27.4, 16, 0.58],
      [89.4, 28.2, 13, 0.55],
      [66.4, 46.4, 9, 0.6],
      [73.4, 47.4, 1, 0.58],
      [67.2, 51.2, 5, 0.55],
      [74.2, 51.4, 13, 0.56],
      [34.2, 6.8, 8, 0.6],
      [45.2, 4.8, 5, 0.58],
      [47.4, 6.8, 1, 0.55],
    ];
    for (const [tx, ty, n, scale] of groves) this.addTree(tx, ty, n, scale);

    // Soft shade beneath the woodland clusters.
    for (const [tx, ty, scale] of [
      [11, 11, 2.6],
      [40, 52, 3.4],
      [8, 53, 2.6],
      [91, 47, 2.4],
      [82, 28, 3.2],
      [69, 49, 2.6],
      [56, 11, 2.6],
      [20, 4, 3.4],
      [47, 4, 2.6],
      [4, 23, 2.2],
      [93, 20, 2.4],
      [20, 53, 2.8],
    ]) {
      this.add
        .image(tx * TILE, ty * TILE, "grass-shade")
        .setScale(scale)
        .setAlpha(0.9)
        .setDepth(-950);
    }

    // The pond, laid flat so ripples and lotuses can sit on the water.
    const pond = this.add
      .image(18 * TILE, 45 * TILE, propKey(2))
      .setOrigin(0.5, 1)
      .setScale(2.2);
    pond.setDepth(pond.y - 500);
    this.block(pond.x - 108, pond.y - 108, 118, 104);
    this.block(pond.x, pond.y - 116, 150, 136);
    this.block(pond.x + 108, pond.y - 108, 118, 104);
    this.addPondRipples(pond.x, pond.y);

    // Farmhouse garden and yard.
    this.addProp(16, 26.2, 21.0, 0.72, {
      note: "Sunbeam Valley Farm — established 1892.",
      block: { w: 18, h: 10 },
    });
    this.addFlora(117, 34.6, 18.4, 0.5, { note: "A birdhouse waiting for spring tenants." });
    this.addFlora(109, 33.5, 20.4, 0.5, { block: { w: 14, h: 12 } });
    this.addFlora(121, 32.3, 21.3, 0.34);
    this.addFlora(122, 27.4, 23.0, 0.48, { block: { w: 42, h: 18 } });
    this.addFlora(115, 38, 18.1, 0.5, { block: { w: 36, h: 14 } });
    this.addFlora(114, 35.8, 19.4, 0.42);
    this.addFlora(90, 37.2, 20.2, 0.42);
    this.addFlora(91, 34.4, 16.8, 0.4);
    this.addFlora(108, 36, 15.9, 0.46, {
      note: "A stone birdbath, refilled by the morning dew.",
      block: { w: 26, h: 18 },
    });
    this.addFlora(116, 39.2, 21.0, 0.45, {
      note: "A quiet bench with a view of the whole farm.",
      block: { w: 48, h: 16 },
    });
    this.addFlora(111, 39.4, 19.2, 0.4, { block: { w: 34, h: 14 } });
    this.addFlora(118, 35.2, 28.6, 0.38, { block: { w: 32, h: 14 } });

    // Flower borders around the crop beds.
    for (const [tx, n, scale] of [
      [14.2, 48, 0.34],
      [15.5, 55, 0.3],
      [16.8, 50, 0.32],
      [18.1, 57, 0.3],
      [19.4, 62, 0.32],
      [20.7, 74, 0.3],
      [22.0, 58, 0.32],
    ] as [number, number, number][]) {
      this.addFlora(n, tx, 24.05, scale);
    }
    for (const [tx, n, scale] of [
      [14.4, 74, 0.3],
      [15.8, 49, 0.32],
      [17.2, 64, 0.3],
      [18.6, 55, 0.3],
      [20.0, 50, 0.32],
      [21.4, 57, 0.3],
    ] as [number, number, number][]) {
      this.addFlora(n, tx, 34.1, scale);
    }
    this.addFlora(115, 12.7, 26.6, 0.46, {
      note: "A climbing trellis at the corner of the field.",
      block: { w: 30, h: 12 },
    });
    this.addFlora(115, 23.3, 24.5, 0.44, {
      note: "Sweet peas climb the garden trellis.",
      block: { w: 30, h: 12 },
    });
    this.addFlora(109, 23.4, 33.4, 0.36, { block: { w: 12, h: 10 } });

    // Barnyard.
    this.addFlora(107, 49.6, 22.8, 0.52, { block: { w: 46, h: 20 } });
    this.addFlora(107, 51.1, 24.0, 0.46, { block: { w: 40, h: 18 } });
    this.addFlora(106, 47.7, 23.0, 0.48, { block: { w: 20, h: 12 } });
    this.addFlora(122, 44.0, 24.4, 0.44, { block: { w: 38, h: 16 } });
    this.addFlora(103, 52.4, 21.0, 0.4);
    this.addProp(16, 56.6, 17.0, 0.7, { note: "A windmill sign, paint worn soft by the weather." });
    this.addFlora(107, 54.0, 17.4, 0.46, { block: { w: 40, h: 18 } });
    this.addFlora(107, 55.6, 18.4, 0.4, { block: { w: 34, h: 16 } });
    this.addFlora(106, 59.8, 17.6, 0.44, { block: { w: 18, h: 12 } });
    this.addFlora(103, 52.9, 14.8, 0.38);
    this.addFlora(122, 59.7, 19.4, 0.42, { block: { w: 34, h: 16 } });

    // Orchard understory.
    this.addFlora(116, 16.5, 15.4, 0.42, {
      note: "A shady orchard bench. The apples smell wonderful.",
      block: { w: 42, h: 14 },
    });
    this.addFlora(102, 20.8, 15.2, 0.42);
    this.addFlora(103, 9.8, 11.4, 0.38);
    this.addFlora(79, 8.9, 10.2, 0.28);
    this.addFlora(80, 21.6, 13.9, 0.28);
    this.addFlora(101, 23.8, 8.0, 0.36);
    this.addFlora(114, 12.6, 15.2, 0.38);
    this.addFlora(88, 20.2, 16.4, 0.34);

    // Pond camp.
    this.addFlora(116, 22.9, 47.3, 0.46, {
      note: "The best bench on the farm. Frogs sing here at dusk.",
      block: { w: 48, h: 16 },
    });
    this.addFlora(110, 29.0, 45.2, 0.48, {
      note: "A little campfire, ready for a kettle and a story.",
      block: { w: 36, h: 20 },
    });
    this.addFlora(102, 31.2, 46.0, 0.44);
    this.addFlora(103, 27.2, 47.4, 0.38);
    this.addFlora(79, 10.2, 44.4, 0.3);
    this.addFlora(78, 25.0, 46.2, 0.3);
    this.addProp(8, 20.5, 46.4, 0.7, { note: "Stepping stones trace the shallow edge of the pond." });
    this.addFlora(69, 15.2, 43.0, 0.44);
    this.addFlora(70, 20.4, 41.5, 0.42);
    this.addFlora(67, 11.6, 45.4, 0.46);
    this.addFlora(67, 24.8, 43.6, 0.42);
    this.addFlora(68, 23.2, 40.8, 0.34);
    this.addFlora(114, 13.8, 46.8, 0.4);
    this.addFlora(48, 7.6, 44.4, 0.38);
    this.addFlora(58, 26.5, 48.0, 0.36);

    // Village square.
    this.addProp(16, 62.3, 37.0, 0.72, {
      note: "Sunbeam Village Market is just down the lane.",
      block: { w: 18, h: 10 },
    });
    this.addFlora(109, 63.0, 34.2, 0.42, { block: { w: 14, h: 12 } });
    this.addFlora(111, 67.4, 34.5, 0.36, { block: { w: 30, h: 14 } });
    this.addFlora(114, 66.7, 35.9, 0.38);
    this.addFlora(90, 68.2, 36.4, 0.36);
    this.addFlora(108, 78.2, 34.8, 0.56, {
      note: "The square's birdbath fountain, bright with splashes.",
      block: { w: 32, h: 20 },
    });
    this.addFlora(116, 74.6, 36.7, 0.44, { block: { w: 44, h: 15 } });
    this.addFlora(116, 82.0, 36.7, 0.44, { block: { w: 44, h: 15 } });
    this.addFlora(109, 67.8, 36.2, 0.48, { block: { w: 14, h: 12 } });
    this.addFlora(109, 88.8, 36.3, 0.46, { block: { w: 14, h: 12 } });
    this.addFlora(109, 74.0, 32.6, 0.36);
    this.addFlora(109, 81.4, 32.6, 0.36);
    this.addFlora(111, 69.0, 34.6, 0.38, { block: { w: 32, h: 14 } });
    this.addFlora(111, 74.4, 34.4, 0.36, { block: { w: 30, h: 14 } });
    this.addFlora(114, 77.0, 36.1, 0.38);
    this.addFlora(90, 79.5, 36.2, 0.38);
    this.addFlora(91, 76.8, 35.8, 0.36);
    this.addFlora(114, 72.8, 36.8, 0.38);
    this.addFlora(114, 84.8, 35.2, 0.38);
    this.addFlora(90, 87.2, 33.4, 0.36);
    this.addFlora(91, 72.0, 33.1, 0.34);
    this.addFlora(109, 72.0, 39.1, 0.36, { block: { w: 12, h: 10 } });
    this.addFlora(109, 84.6, 39.1, 0.36, { block: { w: 12, h: 10 } });
    this.addFlora(122, 66.6, 37.5, 0.42, { block: { w: 34, h: 16 } });
    this.addFlora(107, 87.8, 38.8, 0.42, { block: { w: 36, h: 16 } });
    this.addFlora(118, 89.7, 37.4, 0.36, { block: { w: 30, h: 13 } });

    // The mushroom cottage at the edge of the south wood.
    this.addFlora(79, 67.6, 47.1, 0.3);
    this.addFlora(81, 72.4, 47.0, 0.28);
    this.addFlora(78, 66.4, 49.2, 0.28);
    this.addFlora(101, 73.2, 49.5, 0.34);
    this.addFlora(114, 68.0, 47.4, 0.36);
    this.addFlora(114, 71.8, 47.8, 0.34);
    this.addFlora(109, 68.5, 49.4, 0.34, { block: { w: 12, h: 10 } });
    this.addFlora(116, 72.6, 50.2, 0.4, {
      note: "A bench in the mushroom cottage garden.",
      block: { w: 40, h: 14 },
    });

    // Woodland details.
    this.addFlora(104, 7.2, 33.8, 0.42);
    this.addFlora(78, 6.2, 32.6, 0.28);
    this.addFlora(81, 34.8, 53.6, 0.3);
    this.addFlora(82, 37.4, 54.2, 0.28);
    this.addFlora(101, 40.5, 8.8, 0.34);
    this.addFlora(103, 44.0, 6.2, 0.36);
    this.addFlora(104, 66.5, 50.5, 0.4);
    this.addFlora(102, 69.0, 51.4, 0.42);
    this.addFlora(79, 61.5, 54.0, 0.3);
    this.addFlora(78, 86.8, 52.0, 0.3);

    this.scatterGroundCover();
    this.preplantCrops();
    this.addCritters();
    this.addAmbientLife(house);
  }

  private addPondRipples(x: number, y: number) {
    const spots: [number, number, number, number][] = [
      [-112, -58, 1.35, 0],
      [58, -84, 1.1, 700],
      [-22, -18, 1.5, 1400],
      [104, -38, 1.2, 2100],
      [18, -118, 0.9, 3000],
    ];
    for (const [dx, dy, scale, delay] of spots) {
      const ripple = this.add
        .image(x + dx, y + dy, "ripple")
        .setScale(scale)
        .setAlpha(0)
        .setDepth(y - 490);
      this.tweens.add({
        targets: ripple,
        alpha: { from: 0, to: 0.55 },
        scale: { from: scale, to: scale * 1.35 },
        duration: 2600,
        delay,
        repeat: -1,
        yoyo: true,
        ease: "Sine.inOut",
      });
    }
  }

  private scatterGroundCover() {
    const rnd = mulberry32(0x5eed_51ee);
    const flowers = [48, 49, 50, 52, 53, 54, 55, 57, 58, 62, 64, 74, 88, 89];
    const tufts = [85, 88, 89];
    for (let i = 0; i < 1200; i++) {
      const tx = 2 + Math.floor(rnd() * (MAP_W - 4));
      const ty = 2 + Math.floor(rnd() * (MAP_H - 4));
      const tile = this.terrain.getTileAt(tx, ty);
      if (!tile || !isGrassTile(tile.index)) continue;
      if (this.occupied.has(`${tx},${ty}`)) continue;
      const meadow = tile.index >= T.GRASS + 4;
      const chance = meadow ? 0.46 : 0.2;
      if (rnd() > chance) continue;

      const x = (tx + 0.18 + rnd() * 0.64) * TILE;
      const y = (ty + 0.88) * TILE;
      const useTuft = rnd() < 0.38;
      const key = floraKey(useTuft ? tufts[Math.floor(rnd() * tufts.length)] : flowers[Math.floor(rnd() * flowers.length)]);
      const image = this.add
        .image(x, y, key)
        .setOrigin(0.5, 1)
        .setScale(useTuft ? 0.3 + rnd() * 0.16 : 0.3 + rnd() * 0.17);
      image.setDepth(y);
    }

    // Clover and daisy clusters in the lawn.
    for (let i = 0; i < 80; i++) {
      const tx = 22 + Math.floor(rnd() * 22);
      const ty = 16 + Math.floor(rnd() * 26);
      const tile = this.terrain.getTileAt(tx, ty);
      if (!tile || !isGrassTile(tile.index)) continue;
      if (this.occupied.has(`${tx},${ty}`)) continue;
      const key = floraKey(rnd() < 0.55 ? 64 : rnd() < 0.5 ? 55 : 74);
      const image = this.add
        .image((tx + rnd()) * TILE, (ty + 0.9) * TILE, key)
        .setOrigin(0.5, 1)
        .setScale(0.26 + rnd() * 0.1);
      image.setDepth(image.y);
    }
  }

  private preplantCrops() {
    const rnd = mulberry32(0x4242_cafe);
    const beds: { y: number; types: CropType[] }[] = [
      { y: 25, types: ["carrot", "carrot", "carrot", "carrot", "carrot", "carrot", "carrot", "carrot", "carrot"] },
      {
        y: 28,
        types: [
          "strawberry",
          "strawberry",
          "strawberry",
          "strawberry",
          "carrot",
          "strawberry",
          "strawberry",
          "strawberry",
          "strawberry",
        ],
      },
      {
        y: 31,
        types: ["sunflower", "sunflower", "sunflower", "pumpkin", "pumpkin", "pumpkin", "tomato", "tomato", "tomato"],
      },
    ];
    for (const bed of beds) {
      for (let col = 0; col < 9; col++) {
        for (let row = 0; row < 2; row++) {
          if (rnd() < 0.07) continue;
          const type = bed.types[col];
          const roll = rnd();
          const stage = roll < 0.38 ? 3 : roll < 0.67 ? 2 : roll < 0.87 ? 1 : 0;
          this.plantAt(14 + col, bed.y + row, type, stage);
        }
      }
    }
  }

  private plantAt(tx: number, ty: number, type: CropType, stage: number) {
    const art = CROP_STAGE_ART[type][stage];
    const sprite = this.add
      .image(tx * TILE + TILE / 2, ty * TILE + TILE - 3, cropStageKey(type, stage))
      .setOrigin(0.5, 1)
      .setScale(art.scale);
    sprite.setDepth(sprite.y);
    this.crops.set(`${tx},${ty}`, { x: tx, y: ty, type, stage, watered: false, sprite });
  }

  private addCritters() {
    const critters: [number, number, string][] = [
      [46.4, 24.8, "critter-hen-white"],
      [48.8, 25.6, "critter-hen-brown"],
      [50.2, 24.3, "critter-hen-white"],
      [46.0, 26.4, "critter-chick"],
    ];
    for (const [tx, ty, key] of critters) {
      const x = tx * TILE;
      const y = ty * TILE;
      const shadow = this.add
        .image(x, y - 4, "shadow")
        .setDisplaySize(30, 10)
        .setAlpha(0.28)
        .setDepth(y - 2);
      const sprite = this.add.image(x, y, key).setOrigin(0.5, 1).setScale(0.28);
      sprite.setDepth(y);
      this.addNote(sprite, "Cluck cluck. The hens are very proud of today's eggs.");
      this.critters.push({ sprite, shadow });
      this.tweens.add({
        targets: sprite,
        x: x + (Math.random() < 0.5 ? -18 : 18),
        duration: 1800 + Math.random() * 1600,
        yoyo: true,
        repeat: -1,
        ease: "Sine.inOut",
        onYoyo: () => sprite.setFlipX(!sprite.flipX),
        onRepeat: () => sprite.setFlipX(!sprite.flipX),
      });
      this.tweens.add({
        targets: sprite,
        y: y - 2,
        duration: 520 + Math.random() * 280,
        yoyo: true,
        repeat: -1,
        ease: "Sine.inOut",
      });
    }
  }

  private addAmbientLife(house: Phaser.GameObjects.Image) {
    this.chimney = { x: house.x + 34, y: house.y - 154, depth: house.y + 4 };

    const butterflySpots: [number, number, number][] = [
      [34.0, 19.0, 46],
      [37.6, 18.0, 63],
      [18.5, 12.0, 52],
      [20.0, 48.0, 57],
      [77.5, 35.5, 61],
      [47.0, 8.0, 43],
    ];
    for (const [tx, ty, tint] of butterflySpots) {
      const x = tx * TILE;
      const y = ty * TILE;
      const b = this.add
        .image(x, y, "butterfly-0")
        .setScale(2)
        .setTint(tint)
        .setDepth(5000);
      this.butterflies.push(b);
      this.tweens.add({
        targets: b,
        x: x + 70 + Math.random() * 40,
        duration: 3200 + Math.random() * 1800,
        yoyo: true,
        repeat: -1,
        ease: "Sine.inOut",
      });
      this.tweens.add({
        targets: b,
        y: y - 26 - Math.random() * 18,
        duration: 1600 + Math.random() * 900,
        yoyo: true,
        repeat: -1,
        ease: "Sine.inOut",
      });
      this.tweens.add({
        targets: b,
        scaleX: 1.2,
        duration: 170,
        yoyo: true,
        repeat: -1,
        ease: "Sine.inOut",
      });
    }

    const rnd = mulberry32(0x900d_1eaf);
    for (let i = 0; i < 24; i++) {
      const x = (10 + rnd() * 80) * TILE;
      const y = (8 + rnd() * 44) * TILE;
      const mote = this.add
        .image(x, y, "sparkle")
        .setScale(0.7 + rnd() * 0.5)
        .setAlpha(0)
        .setTint(0xffe7a3)
        .setDepth(4500);
      this.tweens.add({
        targets: mote,
        y: y - 18 - rnd() * 22,
        alpha: { from: 0, to: 0.5 + rnd() * 0.25 },
        duration: 2000 + rnd() * 1800,
        delay: rnd() * 2600,
        yoyo: true,
        repeat: -1,
        ease: "Sine.inOut",
      });
    }
  }

  private chimney = { x: 0, y: 0, depth: 0 };

  private puffChimney() {
    if (!this.chimney.x) return;
    const puff = this.add
      .image(this.chimney.x + Phaser.Math.Between(-4, 4), this.chimney.y, "smoke-puff")
      .setScale(0.9)
      .setAlpha(0.5)
      .setDepth(this.chimney.depth);
    this.tweens.add({
      targets: puff,
      x: puff.x + Phaser.Math.Between(-12, 16),
      y: puff.y - Phaser.Math.Between(26, 42),
      alpha: 0,
      scale: 2.2,
      duration: 2500,
      ease: "Quad.out",
      onComplete: () => puff.destroy(),
    });
  }

  private spawnPlayer() {
    this.player = this.physics.add.sprite(30.5 * TILE, 21.1 * TILE, "player-down-0");
    this.player.setSize(12, 8).setOffset(10, 36);
    this.player.setCollideWorldBounds(true);
    this.player.setDepth(this.player.y + 20);
    this.physics.world.setBounds(0, 0, WORLD_W, WORLD_H);
    this.physics.add.collider(this.player, this.obstacles);

    this.playerShadow = this.add
      .image(this.player.x, this.player.y + 21, "shadow")
      .setDisplaySize(32, 13)
      .setAlpha(0.35)
      .setDepth(this.player.y + 19);
  }

  /* ---------------------------------------------------------------- */
  /* input + interaction                                               */
  /* ---------------------------------------------------------------- */

  private blocked() {
    const state = useGame.getState();
    return !state.started || Boolean(state.overlay) || this.sleeping;
  }

  private tileAt(p: Phaser.Input.Pointer) {
    const world = this.cameras.main.getWorldPoint(p.x, p.y);
    return { tx: Math.floor(world.x / TILE), ty: Math.floor(world.y / TILE) };
  }

  private moveSelector(p: Phaser.Input.Pointer) {
    if (!this.selector || this.blocked()) return;
    const { tx, ty } = this.tileAt(p);
    if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) {
      this.selector.setVisible(false);
      return;
    }
    this.selector.setPosition(tx * TILE, ty * TILE).setVisible(true);
  }

  private clickTile(p: Phaser.Input.Pointer) {
    if (this.blocked()) return;
    const { tx, ty } = this.tileAt(p);
    this.useTool(tx, ty);
  }

  private playerTile() {
    return {
      tx: Math.floor(this.player.x / TILE),
      ty: Math.floor((this.player.y + 20) / TILE),
    };
  }

  private useFacingTile() {
    if (this.blocked() || !this.player) return;
    const { tx, ty } = this.playerTile();
    const dx = this.facing === "left" ? -1 : this.facing === "right" ? 1 : 0;
    const dy = this.facing === "up" ? -1 : this.facing === "down" ? 1 : 0;
    this.useTool(tx + dx, ty + dy);
  }

  private useTool(tx: number, ty: number) {
    if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return;
    const { tx: ptx, ty: pty } = this.playerTile();
    if (Math.hypot(tx - ptx, ty - pty) > RANGE) {
      useGame.getState().say("Too far away. Step a little closer.");
      return;
    }

    const store = useGame.getState();
    const slot = HOTBAR[store.selected];
    const tool = slot?.id;
    const key = `${tx},${ty}`;
    const crop = this.crops.get(key);
    const tile = this.terrain.getTileAt(tx, ty);
    const cx = tx * TILE + TILE / 2;
    const cy = ty * TILE + TILE / 2;

    if (!tile) return;
    if (!tool) {
      store.say("That hotbar slot is empty.");
      return;
    }
    if (tool === "wood") {
      store.say(`A sturdy stack of oak wood. (${store.inventory.wood ?? 0} pieces)`);
      return;
    }

    switch (tool) {
      case "hoe": {
        if (crop) {
          store.say("Something is already growing there.");
          return;
        }
        if (!isTillableTile(tile.index)) {
          store.say("You can only till open grass or bare earth.");
          return;
        }
        if (!store.spendStamina(3)) return;
        this.terrain.putTileAt(T.SOIL + Phaser.Math.Between(0, VARIANTS.soil - 1), tx, ty);
        this.puff(cx, cy, 0x7a4e30);
        store.say("Tilled the soil. Plant seeds from slot 4.");
        break;
      }
      case "can": {
        if (isWetTile(tile.index)) {
          store.say("This soil is already soaked.");
          return;
        }
        if (!isSoilTile(tile.index)) {
          store.say("Water the tilled soil, not the wild grass.");
          return;
        }
        if (!store.spendStamina(2)) return;
        const variant = (tile.index - T.SOIL) % VARIANTS.soil;
        this.terrain.putTileAt(T.WET + variant, tx, ty);
        if (crop) crop.watered = true;
        this.puff(cx, cy, 0x6aa8d6);
        store.say("Watered the soil.");
        break;
      }
      case "seeds": {
        if (crop) {
          store.say("Something is already growing there.");
          return;
        }
        if (!isSoilTile(tile.index) && !isWetTile(tile.index)) {
          store.say("Till the soil first, then plant your seeds.");
          return;
        }
        const type = store.selectedSeed;
        const id = seedItemId(type);
        const count = store.inventory[id] ?? 0;
        if (count <= 0) {
          store.say(`No ${CROPS[type].seedName} left. Visit the market (B).`);
          return;
        }
        if (!store.spendStamina(2)) return;
        this.plantAt(tx, ty, type, 0);
        this.crops.get(key)!.watered = isWetTile(tile.index);
        store.removeItem(id, 1);
        const left = useGame.getState().inventory[id] ?? 0;
        store.say(
          left > 0
            ? `Planted ${CROPS[type].seedName}. ${left} left.`
            : `Planted the last of your ${CROPS[type].seedName}. Visit the market (B) for more.`,
        );
        break;
      }
      case "harvest": {
        if (!crop) {
          store.say("Nothing to harvest here.");
          return;
        }
        if (crop.stage < 3) {
          store.say("That isn't ready yet. Water it and give it time.");
          return;
        }
        if (!store.spendStamina(1)) return;
        store.addItem(crop.type, 1);
        store.recordHarvest(crop.type);
        store.say(`Harvested ${CROPS[crop.type].name}!`);
        crop.sprite.destroy();
        this.crops.delete(key);
        this.puff(cx, cy, 0xe8c04a);
        break;
      }
      case "axe": {
        const tree = [...this.trees.values()].find(
          (t) => Math.abs(t.tx - tx) <= 1 && Math.abs(t.ty - ty) <= 1,
        );
        if (!tree) {
          store.say("Nothing to chop here.");
          return;
        }
        if (!store.spendStamina(4)) return;
        tree.hits += 1;
        store.addItem("wood", 2);
        this.tweens.add({
          targets: tree.sprite,
          x: tree.sprite.x + 3,
          duration: 70,
          yoyo: true,
          repeat: 1,
        });
        this.puff(cx, cy, 0xa87440);
        if (tree.hits >= 3) {
          const { tx: ttx, ty: tty } = tree;
          const x = tree.sprite.x;
          const y = tree.sprite.y;
          tree.sprite.destroy();
          tree.body.destroy();
          this.trees.delete(`${ttx},${tty}`);
          this.addFlora(103, x / TILE, y / TILE, 0.36);
          store.say("Chopped down the tree. +2 oak wood.");
        } else {
          store.say(`Chopped 2 oak wood. (${3 - tree.hits} swings left)`);
        }
        break;
      }
      case "pickaxe": {
        if (crop) {
          store.say("The pickaxe would spoil the sprouts.");
          return;
        }
        if (isSoilTile(tile.index) || isWetTile(tile.index)) {
          if (!store.spendStamina(2)) return;
          const variant =
            tile.index >= T.WET
              ? (tile.index - T.WET) % VARIANTS.dirt
              : (tile.index - T.SOIL) % VARIANTS.dirt;
          this.terrain.putTileAt(T.DIRT + variant, tx, ty);
          this.puff(cx, cy, 0x9d836c);
          store.say("Broke up the tilled soil.");
        } else {
          store.say("Nothing to break here.");
        }
        break;
      }
      default:
        store.say("Nothing to use that on.");
    }
  }

  private puff(x: number, y: number, color: number) {
    for (let i = 0; i < 6; i++) {
      const dot = this.add.rectangle(x, y, 2, 2, color).setDepth(7000);
      this.tweens.add({
        targets: dot,
        x: x + Phaser.Math.Between(-14, 14),
        y: y - Phaser.Math.Between(6, 20),
        alpha: 0,
        duration: 400,
        ease: "Quad.out",
        onComplete: () => dot.destroy(),
      });
    }
  }

  private tickTime() {
    if (this.blocked()) return;
    const store = useGame.getState();
    store.setTime(store.time + 5);

    for (const crop of this.crops.values()) {
      if (!crop.watered || crop.stage >= 3) continue;
      const tile = this.terrain.getTileAt(crop.x, crop.y);
      if (!tile || !isWetTile(tile.index)) continue;
      crop.watered = false;
      crop.stage += 1;
      const art = CROP_STAGE_ART[crop.type][crop.stage];
      crop.sprite.setTexture(cropStageKey(crop.type, crop.stage)).setScale(art.scale);
      this.terrain.putTileAt(T.SOIL + (tile.index - T.WET), crop.x, crop.y);
      if (Math.random() < 0.25) {
        const sparkle = this.add
          .image(crop.sprite.x + Phaser.Math.Between(-8, 8), crop.sprite.y - 8, "sparkle")
          .setDepth(crop.sprite.depth + 1);
        this.tweens.add({
          targets: sparkle,
          y: sparkle.y - 14,
          alpha: 0,
          duration: 700,
          onComplete: () => sparkle.destroy(),
        });
      }
    }
  }

  private setRain(on: boolean) {
    if (!on) {
      for (const drop of this.rainDrops) drop.destroy();
      this.rainDrops = [];
      this.rainTint?.destroy();
      this.rainTint = undefined;
      return;
    }
    if (this.rainDrops.length > 0) return;

    this.rainTint = this.add
      .rectangle(0, 0, VIEW_W, VIEW_H, 0x375a6b, 0.1)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(8200);

    for (let i = 0; i < 72; i++) {
      const drop = this.add
        .image(Math.random() * VIEW_W, Math.random() * VIEW_H, "rain")
        .setScrollFactor(0)
        .setAlpha(0.32 + Math.random() * 0.28)
        .setDepth(8400);
      const duration = 540 + Math.random() * 300;
      this.tweens.add({
        targets: drop,
        y: VIEW_H + 24,
        duration,
        delay: Math.random() * duration,
        repeat: -1,
      });
      this.rainDrops.push(drop);
    }
  }

  private sleep() {
    if (this.blocked() || this.sleeping) return;
    this.sleeping = true;
    const cam = this.cameras.main;
    cam.fadeOut(400, 0, 0, 0);
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      const store = useGame.getState();
      for (let y = 0; y < MAP_H; y++) {
        for (let x = 0; x < MAP_W; x++) {
          const tile = this.terrain.getTileAt(x, y);
          if (tile && isWetTile(tile.index)) {
            this.terrain.putTileAt(T.SOIL + ((tile.index - T.WET) % VARIANTS.soil), x, y);
          }
        }
      }
      store.nextDay();
      const rainy = useGame.getState().weather === "rainy";
      if (rainy) {
        for (let y = 0; y < MAP_H; y++) {
          for (let x = 0; x < MAP_W; x++) {
            const tile = this.terrain.getTileAt(x, y);
            if (tile && isSoilTile(tile.index)) {
              this.terrain.putTileAt(T.WET + ((tile.index - T.SOIL) % VARIANTS.wet), x, y);
            }
          }
        }
      }
      for (const crop of this.crops.values()) crop.watered = rainy;
      this.setRain(rainy);
      this.player.setPosition(30.5 * TILE, 21.1 * TILE).setVelocity(0, 0);
      cam.fadeIn(550, 0, 0, 0);
      cam.once(Phaser.Cameras.Scene2D.Events.FADE_IN_COMPLETE, () => {
        this.sleeping = false;
      });
    });
  }

  /* ---------------------------------------------------------------- */

  update(_time: number, delta: number) {
    if (!this.player) return;
    if (this.blocked()) {
      this.player.setVelocity(0, 0);
      return;
    }

    const left = this.cursors.left.isDown || this.keys.A.isDown;
    const right = this.cursors.right.isDown || this.keys.D.isDown;
    const up = this.cursors.up.isDown || this.keys.W.isDown;
    const down = this.cursors.down.isDown || this.keys.S.isDown;

    let vx = (right ? 1 : 0) - (left ? 1 : 0);
    let vy = (down ? 1 : 0) - (up ? 1 : 0);
    if (vx !== 0 && vy !== 0) {
      vx *= Math.SQRT1_2;
      vy *= Math.SQRT1_2;
    }
    const speed = 118;
    this.player.setVelocity(vx * speed, vy * speed);

    const moving = vx !== 0 || vy !== 0;
    if (moving) {
      if (Math.abs(vx) >= Math.abs(vy)) this.facing = vx < 0 ? "left" : "right";
      else this.facing = vy < 0 ? "up" : "down";
      this.walkClock += delta;
      if (this.walkClock > 165) {
        this.walkClock = 0;
        this.frame = this.frame ? 0 : 1;
      }
    } else {
      this.frame = 0;
      this.walkClock = 0;
    }

    const dir = this.facing === "left" ? "right" : this.facing;
    this.player.setTexture(`player-${dir}-${this.frame}`);
    this.player.setFlipX(this.facing === "left");
    this.player.setDepth(this.player.y + 20);

    this.playerShadow.setPosition(this.player.x, this.player.y + 21).setDepth(this.player.y + 19);

    for (const critter of this.critters) {
      critter.shadow.setPosition(critter.sprite.x, critter.sprite.y - 3);
    }
  }
}
