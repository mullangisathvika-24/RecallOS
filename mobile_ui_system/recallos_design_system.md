---
name: "RecallOS — Editorial Notebook & Precision Utility"
description: "Calm editorial notebook and precision local-first memory utility design system for RecallOS mobile (390x844)."
---

## Overview

RecallOS is a warm, deeply tactile, local-first personal memory, habit, and lesson-planning utility designed for quiet focus on 390×844 mobile viewports (React Native / Expo target). The "Stationery & Utility" visual language pairs warm natural paper surfaces (`#F7F4EC` canvas, `#FFFFFF` crisp ivory cards, `#EFECE4` grouped panels) with tactile letterpress depth (1px `#DCD6CC` bottom edge lips and `0 2px 3px rgba(21,21,21,0.04)` paper-offset elevation), tabular-numeral monospace metadata, primary forest moss green (`#1C3F30`), and warm terracotta amber (`#C7622B`) momentum accents.

### Do's and Don'ts
- **Do** use 1px `#DCD6CC` hairline borders, subtle paper-offset depth (`0 2px 3px rgba(21,21,21,0.04)` with a 1px bottom lip), and tonal surface steps (`#F7F4EC` → `#EFECE4` → `#FFFFFF`).
- **Do** apply `font-mono` with `tabular-nums` (`font-variant-numeric: tabular-nums`) to all timestamps, memory IDs, habit streak counts, match scores, and progress metrics (12px floor).
- **Do** include subtle spring/bounce micro-interaction cues (`active:scale-[0.98]`, spring-loaded checkbox ticks, tactile bottom-sheet drag handles) and enforce minimum 44px touch targets.
- **Don't** use purple, indigo, or pink gradients, neon glows, glassmorphism (`backdrop-blur`), or heavy blurry drop shadows.
- **Don't** use rainbow tag walls, emoji-prefixed headings, fake pulsing "Live" dots, or marketing hype copy.

## Colors

The palette is anchored in warm natural paper neutrals (`#F7F4EC`, `#FFFFFF`, `#EFECE4`) and deep carbon ink (`#151515`), paired with forest moss green (`#1C3F30`) for primary actions, terracotta amber (`#C7622B`) for streaks and momentum, muted tactile tag pills (`#E6ECE8`, `#F6EEE2`, `#EAEBF2`), and refined madder red (`#9B2222` on `#FDF2F2` with `#F1D4D4` border) for destructive actions.

```yaml
colors:
  forest-green: "#1C3F30"
  on-forest-green: "#FFFFFF"
  forest-tint: "#E6ECE8"
  on-forest-tint: "#13291F"
  amber-accent: "#C7622B"
  on-amber-accent: "#151515"
  amber-tint: "#F6EEE2"
  on-amber-tint: "#7A3B17"
  tag-note: "#E6ECE8"
  on-tag-note: "#1C3F30"
  tag-clip: "#F6EEE2"
  on-tag-clip: "#7A3B17"
  tag-voice: "#EAEBF2"
  on-tag-voice: "#2F354D"
  canvas: "#F7F4EC"
  on-canvas: "#151515"
  surface-card: "#FFFFFF"
  on-surface-card: "#151515"
  surface-panel: "#EFECE4"
  on-surface-panel: "#151515"
  ink-primary: "#151515"
  ink-secondary: "#52504B"
  ink-muted: "#8C8880"
  hairline: "#DCD6CC"
  outline: "#8C8880"
  error: "#9B2222"
  on-error: "#FFFFFF"
  error-container: "#FDF2F2"
  on-error-container: "#9B2222"
  error-border: "#F1D4D4"
  warning: "#8C421B"
  on-warning: "#FFFFFF"
  warning-container: "#F6EEE2"
  on-warning-container: "#5C2A0F"
  light:
    primary: "#1C3F30"
    on-primary: "#FFFFFF"
    primary-container: "#E6ECE8"
    on-primary-container: "#13291F"
    secondary: "#52504B"
    on-secondary: "#FFFFFF"
    surface: "#F7F4EC"
    on-surface: "#151515"
    surface-variant: "#EFECE4"
    on-surface-variant: "#52504B"
    outline: "#8C8880"
    outline-variant: "#DCD6CC"
```

## Typography

A three-role typographic hierarchy: **Buenard** (editorial serif) for screen titles and primary empty-state headings, **PT Sans** (humanist sans-serif) for body notes, form labels, and navigation, and **PT Mono** (monospace with tabular numerals, 12px floor) for timestamps, IDs, streaks, scores, and sync cursors.

```yaml
typography:
  headline-lg:
    fontFamily: "Buenard"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Buenard"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.15px
  title-md:
    fontFamily: "PT Sans"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "PT Sans"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-sm:
    fontFamily: "PT Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "PT Sans"
    fontSize: 14px
    fontWeight: 700
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "PT Sans"
    fontSize: 12px
    fontWeight: 700
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "PT Mono"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "PT Mono"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.2px
```

## Layout & Spacing

Designed for 390×844 portrait mobile frames on a strict 4px/8px grid. Horizontal page padding is `16px` (`page-margin`), card internal padding is `16px` (`gutter-md`), and vertical rhythm between stacked cards is `12px` (`gutter-sm-md`) or `8px` (`gutter-sm`). All interactive targets maintain a minimum `44px` height.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  page-margin: 16px
  touch-min: 44px
```

## Elevation & Depth

Tactile letterpress and paper-offset depth: floating cards, interactive buttons, and bottom sheets use crisp 1px `#DCD6CC` borders with a subtle 1px bottom edge lip and soft paper shadow (`shadowOffset: {width: 0, height: 2}`, `shadowOpacity: 0.04`, `shadowRadius: 3`). No heavy blurry drop shadows, no neon glows, and no glassmorphism.

## Shapes

Restrained, utilitarian corner radii that echo index cards and notebook tabs.

```yaml
rounded:
  xs: 4px
  sm: 6px
  DEFAULT: 8px
  md: 10px
  lg: 12px
  full: 9999px
```

## Motion & Micro-interaction

Tactile, spring-loaded micro-interactions: pressed cards and buttons scale subtly (`0.98`), checkboxes animate with an inner spring fill, bottom sheets expose a tactile drag handle, and loaders feel mechanical rather than glowing.

```yaml
motion:
  state-change:
    duration: 140ms
    delay: 0ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
  sheet-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone**: Calm, factual, concise, and devoid of marketing hype.
- **Capitalisation**: Sentence case across all headings, buttons, tabs, and labels.
- **Action Labels**: Specific verb-noun phrases (`Save memory`, `Capture first memory`, `Sync now`, `Drain embeddings`, `Add habit`, `Add task`, `Use cached items`).
- **Metadata**: ISO-style or compact monospace dates (`2026-12-23 20:42`), short IDs (`mem_01J9K4`), and explicit sync cursors (`cursor: 4812`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Bottom Nav** → `@components/bottom-nav.html` — `bottom-nav-default`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
