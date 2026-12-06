---
name: "Sunbeam Valley — 16-Bit Cozy Farm UI"
description: "100% pixelated 16-bit retro cozy farming game UI with carved timber borders, warm parchment panels, and crisp pixel typography."
---

## Overview

Sunbeam Valley embodies a warm, nostalgic, handcrafted 16-bit retro cozy farming aesthetic inspired by classic top-down pixel farming sims. Every surface feels like carved timber, stitched leather, and warm parchment illuminated by golden-hour sunlight. The interface is inviting, tactile, and grounded—designed for desktop web gameplay without any modern glassmorphism, soft drop shadows, gradients, or smooth rounded corners.

## Colors

The palette locks strictly to warm natural materials and vibrant meadow accents:

- **Warm Parchment (`#F5E6C8`)**: Primary UI panel background for modals, tooltips, speech bubbles, and inventory containers, paired with **Dark Timber Text (`#3A2218`)**.
- **Light Wood (`#D9A76A`)**: Secondary panel, header, tab, and button fill representing carved oak boards.
- **Deep Timber Brown (`#4A2C1D`)**: Hard 2px–4px outer pixel borders, button bottom shadows, and structural framing.
- **Highlight Bevel (`#FFF3D6`)**: Inner 2px top/left highlight bevels to give flat pixel panels a carved, tactile edge.
- **Meadow Green (`#5B9A47`)**: Primary accent for action buttons ("Continue Farm", "Buy"), stamina bars, and positive farm indicators.
- **Harvest Gold (`#E8A838`)**: Secondary accent for active inventory selection frames, gold coin counters, and title highlights.
- **Berry Red (`#C94A4A`)**: Danger states, health hearts, and active hotbar focus accents.

```yaml
colors:
  warm-parchment: "#F5E6C8"
  on-warm-parchment: "#3A2218"
  light-wood: "#D9A76A"
  on-light-wood: "#3A2218"
  deep-timber: "#4A2C1D"
  on-deep-timber: "#F5E6C8"
  highlight-bevel: "#FFF3D6"
  on-highlight-bevel: "#3A2218"
  meadow-green: "#5B9A47"
  on-meadow-green: "#032100"
  meadow-green-deep: "#3D6E2E"
  on-meadow-green-deep: "#FFF3D6"
  harvest-gold: "#E8A838"
  on-harvest-gold: "#3A2218"
  berry-red: "#C94A4A"
  on-berry-red: "#FFFFFF"
  dark-text: "#3A2218"
  wood-shadow: "#A87440"
  on-wood-shadow: "#181614"
  slot-well: "#C48F56"
  on-slot-well: "#3A2218"
  backdrop-scrim: "#22140D"
  on-backdrop-scrim: "#F5E6C8"
```

## Typography

Crisp pixel-art typography is mandatory across every element—no smooth modern sans-serif fonts are permitted. **Silkscreen** handles all headings, titles, buttons, badges, and tabular numbers, while **VT323** provides highly readable pixel body copy for descriptions, flavor text, and shopkeeper dialogue.

Icons: Custom inline pixel-art SVG (`shape-rendering="crispEdges"`). Do not load smooth icon fonts.

```yaml
typography:
  display-lg:
    fontFamily: "Silkscreen"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 52px
    letterSpacing: 1px
  display-lg-mobile:
    fontFamily: "Silkscreen"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: 0.5px
  headline-lg:
    fontFamily: "Silkscreen"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: 0px
  headline-md:
    fontFamily: "Silkscreen"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0px
  title-sm:
    fontFamily: "Silkscreen"
    fontSize: 14px
    fontWeight: 700
    lineHeight: 18px
    letterSpacing: 0px
  body-lg:
    fontFamily: "VT323"
    fontSize: 24px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  body-md:
    fontFamily: "VT323"
    fontSize: 20px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  label-md:
    fontFamily: "Silkscreen"
    fontSize: 12px
    fontWeight: 700
    lineHeight: 16px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Silkscreen"
    fontSize: 10px
    fontWeight: 700
    lineHeight: 14px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop web screens target a 16:9 viewport (`1280px` width) with a strict `4px` pixel-grid spacing scale so every border, bevel, and slot aligns cleanly to integer pixel steps.

```yaml
spacing:
  px-1: 4px
  px-2: 8px
  px-3: 12px
  px-4: 16px
  px-5: 20px
  px-6: 24px
  px-8: 32px
  px-12: 48px
```

## Elevation & Depth

Elevation is conveyed purely through hard pixel outlines and carved bevels—never soft blurred drop shadows or translucent glassmorphism:

- **Carved Wood & Parchment Panels**: `3px` or `4px` solid `#4A2C1D` outer border combined with an inner `2px` `#FFF3D6` top-left highlight bevel and `2px` `#A87440` bottom-right inner shade.
- **Chunky Pixel Buttons**: Solid `3px` `#4A2C1D` border with an inner `2px` top highlight and a hard `2px` to `4px` bottom pixel shadow (`box-shadow: 0 4px 0 #4A2C1D`) that depresses on `:active`.
- **Recessed Inventory Slots**: Inset `2px` `#4A2C1D` border over `#C48F56` / `#D9A76A` well, highlighted with `#E8A838` or `#C94A4A` when active/selected.

## Shapes

Strictly square or stepped-pixel corners (`0px` smooth border-radius everywhere). No rounded pills or circular avatars.

```yaml
rounded:
  none: 0px
  DEFAULT: 0px
  sm: 0px
  md: 0px
  lg: 0px
```

## Motion & Micro-interaction

Interactions snap with crisp, stepped retro responsiveness (`75ms`–`120ms`). Buttons translate downward by `2px` on press to match their hard bottom pixel shadow.

```yaml
motion:
  button-press:
    duration: 75ms
    delay: 0ms
    timingFunction: steps(2, end)
  tab-switch:
    duration: 100ms
    delay: 0ms
    timingFunction: steps(2, end)
```

## Voice & Content Strategy

Copy is warm, concise, and grounded in cozy rural village life. Headings and buttons use Title Case (`Continue Farm`, `Strawberry Seeds`, `Your Gold: 1,250 G`). Numbers use `tabular-nums` and consistent formatting (`1,250 G`, `Day 4`, `9:30 AM`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`

## Do's and Don'ts

- **Do** use `0px` border-radius on every panel, button, avatar, slot, and badge.
- **Do** use hard `2px`–`4px` `#4A2C1D` borders and `2px` `#FFF3D6` inner highlight bevels.
- **Do** use `Silkscreen` for headings, labels, and numbers, and `VT323` for body descriptions and dialogue.
- **Do** use crisp inline pixel-art SVGs (`shape-rendering="crispEdges"`) for icons, items, hearts, coins, and weather.
- **Don't** use smooth modern sans-serif fonts, soft blurred shadows, glassmorphism (`backdrop-blur`), or modern gradients.
