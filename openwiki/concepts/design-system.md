---
type: concept
title: Visual design system
description: Tokens and theme switching, the self-hosted fonts and which are preloaded when, the one glass recipe and its zoned layers, per-page accents, the SVG symbol sprite, and the guard specs that stop the cascade from growing back.
tags: [design-system, css, glass, fonts, tokens, theme, accessibility]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-19T18:36:07.811Z
sources:
  - id: openwiki-source-5900f6e68604bb5f8a517b1d
    resource: repo://assets/fonts/README.md
  - id: openwiki-source-f8d10828394c4129061d5b0e
    resource: repo://index.html
  - id: openwiki-source-18b3e09543d9aec927479a89
    resource: repo://prototypes/resume/resume.html
  - id: openwiki-source-83673859e540101063acd6eb
    resource: repo://tests/e2e/css-budget.spec.js
  - id: openwiki-source-b46bc7405033cc37d3dcb36b
    resource: repo://tests/e2e/dead-surface.spec.js
  - id: openwiki-source-9fd312964d7d2d4a59e013f8
    resource: repo://tests/e2e/font-preload.spec.js
  - id: openwiki-source-1c66b3dccb91e0fcb36bf8a2
    resource: repo://tests/e2e/logo-subtle.spec.js
generated: { by: "claude-code", at: "2026-12-19T18:36:07.811Z" }
---

# Visual design system

**Mental model:** tokens decide colour, one glass recipe decides every outer surface, and the active page picks the accent. Dark is the default; `html.light` swaps the token values. A set of guard specs ratchets the stylesheet so a rule that "just needs `!important`" fails the build instead of piling up. [index.html](../../index.html#L205-L238)

```mermaid
flowchart TB
    T["tokens: --bg --w --acc hues - :root dark, html.light overrides"] --> G["glass recipe - --gl-fill --gl-blur --gl-line --gl-drop"]
    DP["data-page on html"] --> A["page accent --pc / --gl-a"]
    A --> BG["#gl-bg: 4 soft shapes behind everything"]
    G --> S["outer surfaces: pills, cards, widgets"]
    G --> P["pop-ups: ~82% solid + blur"]
    S --> N["nested items: tint only, no second blur"]
    V["visitor: data-gl / data-gls / data-glb"] --> G
    V --> BG
```

## Tokens

| Token | Dark | Light | Role |
|---|---|---|---|
| `--bg` / `--bg2` | `#1B1C1D` / `#222425` | `#ECECEC` / `#FFFFFF` | page and raised surface |
| `--w`, `--w60`, `--w12` | `#F4F4F5`, `#A4A7AB`, 12% white | `#0D0D0F`, `#54575B`, 12% ink | text and hairlines (named for "white", inverted in light) |
| `--acc` | `#2FD9BE` | `#007860` | default accent |
| hues (`--blue`…`--sand`, semantic green, amber, red) | bright | darker values | icons, chips, bars |

Light mode is the `light` class on `<html>`, set before first paint from the saved choice; Appearance is its only writer. The old `data-theme` blocks are gone. [index.html](../../index.html#L205-L238) [Core modules](../architecture/core-modules.md)

## Page accents

Each page is graphite plus **one** accent: `--c-home` (sand, overridden to steel blue by the logo look), `--c-projects` (lime), `--c-about` (orange), `--c-roadmap` (grey). A page remaps every hue token to its own `--pc`, so a component written with `--blue` or `--orange` takes the page's colour automatically. The glow behind the page and the search dialog read `--gl-a`, which `data-page` on the root selects. [index.html](../../index.html#L3156-L3164) [index.html](../../index.html#L3189-L3190) [index.html](../../index.html#L3217-L3220) [index.html](../../index.html#L3334-L3335)

## Fonts

Seven self-hosted latin `woff2` files (133 KB in total) and no third-party request; the CSP allows `font-src 'self'` only. `index.html` inlines the `@font-face` rules; the resume pages link the same rules from `assets/fonts/fonts.css` and otherwise carry their own tokens, so a token change in the app does not reach them.

| Role | Family | Notes |
|---|---|---|
| display | Syne 800 | name and page titles; preloaded only above 560 px |
| sans | Space Grotesk | nav, headings |
| read | Outfit | body text |
| mono | JetBrains Mono | labels, topbar metadata |
| data | DM Mono 400/500 | numbers and data |
| initials | Cormorant Garamond 700 italic | only the `V` and `K`; preloaded only above 560 px |

Every family except Cormorant has a size-matched `* Fallback` face (local Arial or Courier New with `size-adjust` and ascent/descent overrides) placed right after it in each stack, so the swap moves nothing. The head preloads exactly the files the first screen draws with; a spec fails if a used font is not preloaded, or a preloaded one is not used, on a phone and on a desktop. [index.html](../../index.html#L179-L198) [Fonts README](../../assets/fonts/README.md#L5-L15) [font-preload spec](../../tests/e2e/font-preload.spec.js#L7-L33) [resume page](../../prototypes/resume/resume.html#L23-L30)

## One glass recipe

Fill, blur and shadow for every outer surface (topbar pills, cards on all pages, widgets) are set **once**, in the GLASSMORPHISM block near the end of the stylesheet; earlier rules keep only border, radius and bars. It is light glass on purpose: blur 10 px (8 px on phones), saturate 1.2, an inset hairline and a soft drop; no refraction.

- **Visitor control:** `data-gl` (on/off), `data-gls` (light, medium, strong: blur 10, 18, 28 px) and `data-glb` (what shows behind: soft glow, shapes, plain) on `<html>`, set by Appearance from the glass widget on Home.
- **Fallbacks come last** so no saved choice can override them: glass off, `prefers-reduced-transparency`, or no `backdrop-filter` support all fall back to a solid `--bg2` surface.
- **Zones:** pop-ups (search panel, modal) are about 82% solid with blur because text sits on them; nested items (tags, chips, sub-cards) get a tint only, never a second blur.
- **`#gl-bg`** is a fixed layer of four soft shapes directly under `<body>`, never inside a `.page` (a `transform` ancestor would break fixed positioning). In light mode Home draws no corner wash and only faint tilted pills, so its tiles sit on the same neutral page as the other pages; flip-board keys are quiet white tiles, and a selected control takes the page accent as a 16% tint. [index.html](../../index.html#L3209-L3248) [index.html](../../index.html#L3274-L3298) [index.html](../../index.html#L3339-L3339) [index.html](../../index.html#L3382-L3399) [glass widget spec](../../tests/e2e/glass-widget.spec.js#L22-L90) [logo-subtle spec](../../tests/e2e/logo-subtle.spec.js)

## Icons

Icons are `<symbol>` entries (115 of them) in one hidden SVG sprite, drawn with `currentColor` and referenced as `<svg class="i"><use href="#…"/></svg>`, so they follow the text colour in both themes and every page hue. No icon font, no CDN, no hard-coded white `rgba()`. [index.html](../../index.html#L3497-L3497)

## Guards that keep it small

| Spec | What it ratchets (current limit) |
|---|---|
| `css-budget` | `!important` outside reduced-motion blocks ≤ 7; blur declarations ≤ 7 and the recipe reads `--gl-blur`; no `html:root:root` specificity patch; no no-op rules; a comment that names an `!important` is followed by one |
| `dead-surface` | every class and id a selector names exists in the markup or script; a page-scoped rule names only classes that page has; every tracked file in `assets/` is referenced |
| `font-preload` | preloads equal the fonts the first screen uses, per viewport |

Limits only go down. If a change needs a new `!important`, the fix is to reorder or scope the rule. See [Editing the portfolio](../workflows/editing-the-portfolio.md) and [Performance model](../operations/performance-model.md). [css-budget spec](../../tests/e2e/css-budget.spec.js#L22-L59) [dead-surface spec](../../tests/e2e/dead-surface.spec.js#L19-L57)
