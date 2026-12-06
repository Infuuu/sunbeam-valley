# Cozy Farm — game screen designs

Pixel-art game screens built with the **Sunbeam Valley** asset pack (world, crops, houses).

## Screens

| Screen | File | Description |
| --- | --- | --- |
| Title | `title_screen.html` / `title_screen.png` | Logo, main menu (New Game / Continue / Options / Credits), farm scenery |
| Gameplay | `farm_screen.html` / `farm_screen.png` | Farm HUD: day/season, coins, energy, quest chip, crop plots, farmhouse, pond, hotbar, mayor dialog |
| Seed shop | `shop_screen.html` / `shop_screen.png` | Mira's Seed Shop modal: seed grid with prices/owned counts, item detail sidebar, buy button |

Each PNG is a 1280×720 capture of its HTML screen.

## How to open

Open any `.html` file in a browser, or view the `.png` previews directly.
The HTML screens are self-contained: they reference `assets/` (sprites) and `fonts/fonts.css`
(pixel fonts embedded as data URIs), so the whole `designs/` folder can be moved around together.

## Asset library

- `assets/stitch_sunbeam_valley_pixel_ui/` — the sprites used by the screens (copied from the three zips
  for portability): `house_01…41`, `tree_01…17`, `tile_01…32`, `world_prop_01…16`, `flora_001…124`.
- `../imported_assets/stitch_sunbeam_valley_pixel_ui/` — the complete extracted asset pack (230 sprites).
- `asset_dims.txt` — pixel dimensions of every sprite.

## Notes

- Sprites are rendered with `image-rendering: pixelated` and layered with hard pixel shadows,
  cream/wood UI panels and a 4px border language for a consistent cozy look.
- UI text uses Pixelify Sans / VT323 (bundled in `fonts/`).
