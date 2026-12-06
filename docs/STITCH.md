# Pulling the Stitch project into Cozy Farm

Project: `projects/5762635906326306029`
MCP endpoint: `https://stitch.googleapis.com/mcp`
Local client: `scripts/stitch.mjs`

The MCP server is registered in `opencode.json`, but every call returns:

```
Request is missing required authentication credential...
```

So one credential is missing. Pick either path.

## Option A — Stitch API key (fastest, recommended)

1. In **Safari or Chrome** (not the in-app browser) open
   <https://stitch.withgoogle.com> and sign in.
2. Click your avatar (top right) → **Stitch settings** → **API keys** →
   **Create key**. Copy it — it is shown once.
3. Save it locally (do not paste it into chat, do not commit it):

   ```sh
   mkdir -p ~/.config/opencode
   pbpaste > ~/.config/opencode/stitch.key
   chmod 600 ~/.config/opencode/stitch.key
   ```

4. Tell the agent "key is in". No restart needed: `scripts/stitch.mjs`
   reads that file directly.

If you also want the MCP server inside OpenCode to authenticate, export the
same value as `STITCH_API_KEY` in the environment OpenCode starts from and
restart it. The config already references `{env:STITCH_API_KEY}`.

## Option B — OAuth through OpenCode

Google's OAuth flow needs a real system browser and a Google Cloud project
with the Stitch API enabled. `gcloud` on this machine is broken
(`/opt/homebrew/bin/python3.13: Undefined error`), so this path needs a
`gcloud` reinstall first. Use Option A unless you specifically need OAuth.

## Option C — manual export (works with zero credentials)

In Stitch, open the project → select a screen → **Export** → HTML/CSS, or
download the screenshot PNG. Drop exports into `designs/stitch/`. Repeat for
each screen. Then the agent works from those files.

## What the agent will do once access works

1. `get_project` → screen instances, titles, sizes, canvas positions.
2. `get_screen` for every screen → `htmlCode.name` + `screenshot.name`.
3. `download_file` for each → `.stitch/designs/<slug>.html` and `.png`.
4. Extract design tokens (palette, type, radii, spacing) into
   `src/design/tokens.css`.
5. Rebuild the in-game HUD/menus from that HTML, keeping Phaser for the
   world. Stitch screens are web UI, so they map to the DOM overlay, not to
   tilemaps.

## Asset formats the game can actually consume

| Use | Format |
| --- | --- |
| HUD, hotbar, menus, dialogue | Screen HTML export + PNG screenshot; individual icons as PNG with transparency, 64×64 or 128×128 |
| Inventory items | PNG, transparent, 32×32 or 64×64, no anti-aliasing |
| World tiles | PNG tileset, 16×16 or 32×32 per tile, transparent, top-down 3/4 view, no scaling |
| Characters | PNG spritesheet, 4 directions × 2–4 frames, consistent frame size |
| Portraits | PNG, transparent, 128×128 or 256×256 |

Flattened concept art (like the four reference images shared earlier) cannot
be sliced into a working tilemap — perspective, tile grid and scale don't
line up. It stays as art direction; the world needs a real tileset.
