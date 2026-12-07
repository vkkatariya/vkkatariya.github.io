---
type: "Reference"
title: "Visual design system"
openwiki_generated: true
verified:
  - by: openwiki/0.9.0
    at: 2026-12-07T20:22:03.742Z
sources:
  - id: openwiki-source-44cb37dc060120cc46fb9c8e
    resource: repo://assets/fonts/fonts.css
  - id: openwiki-source-f8d10828394c4129061d5b0e
    resource: repo://index.html
  - id: openwiki-source-eac8842841e0eba9e400dd52
    resource: repo://prototypes/resume/resume-dark.html
  - id: openwiki-source-18b3e09543d9aec927479a89
    resource: repo://prototypes/resume/resume.html
  - id: openwiki-source-83673859e540101063acd6eb
    resource: repo://tests/e2e/css-budget.spec.js
  - id: openwiki-source-b46bc7405033cc37d3dcb36b
    resource: repo://tests/e2e/dead-surface.spec.js
generated: { by: "claude-code", at: "2026-12-07T20:22:03.742Z" }
---


# Visual design system

The site has a consistent look, but it is implemented as page-local CSS rather than one shared stylesheet. The app ([`index.html`](../../index.html)) holds its tokens and rules in embedded `<style>` blocks (the main sheet, the inlined font faces and a second sheet for the logo look), and the two resume pages declare their own palette; only the `@font-face` rules are shared, through `assets/fonts/fonts.css`. Changing a token in the app does not change the resume pages, so consistency is a convention, not a build-time guarantee. [index.html](../../index.html#L182-L205) [Resume](../../prototypes/resume/resume.html#L22-L27)

## Layers, by purpose

| Layer | Used for | Technique |
|---|---|---|
| Light glassmorphism | the navbar pill and every outer card | one recipe at the end of the stylesheet: translucent fill, `backdrop-filter: blur() saturate(1.2)`, an inset hairline and a soft drop shadow, with a glow behind from `#gl-bg` |
| The logo look | Home | steel blue and champagne taken from the V/K logo, in a second stylesheet (`lg-css`) |
| NeoPOP | calls to action, project cards | an offset 3D shadow in plain CSS (`--np-off`) |
| NothingOS | labels and data widgets | mono labels, dot markers, uppercase tracking |

## Tokens and themes

The app defines the full palette on `:root`: layered backgrounds (`--bg` to `--bg4`), text levels (`--w` to `--w30`), translucent whites, an accent, nine hue colours (blue, teal, cyan, indigo, purple, pink, orange, lime, sand), status colours, shadow and scrim, and glass-surface values. Dark is the default. The light palette applies through the `light` class on `<html>` (what the toggle and the tests use) or `data-theme="light"`; the OS-driven light block only applies under the opt-in `data-theme="auto"`, so visitors whose OS prefers light still get dark unless they choose otherwise. Appearance writes the class and the `theme-color` metas before first paint; see [Core modules](../architecture/core-modules.md). Hue utility classes (`.hue-blue`, ...) map onto a component-level `--h` custom property so components consume palette hues consistently. [index.html](../../index.html#L200-L262) [index.html](../../index.html#L82-L147)

## One accent per page

Pages are graphite plus one accent: `--c-home`, `--c-projects` (lime), `--c-about` (orange) and `--c-roadmap` (a sand grey, with a darker light-theme value). Each page element points every hue token (`--blue`, `--teal`, ... `--acc`, `--h`) at its own `--pc`, so existing `.hue-*` classes collapse to the page colour, and each theme has a darker variant so text keeps contrast. Home's accent starts as sand but the logo look overrides `--c-home` with steel blue (`#B4CBE3` dark, `#2F5272` light) and adds `--lg-steel` and `--lg-warm`. [index.html](../../index.html#L3279-L3320) [index.html](../../index.html#L3457-L3458)

Page-keyed styling reads one attribute: Navigation writes `data-page` on `<html>` and rules such as `html:root[data-page="projects"]{--gl-a:...}` set the glow accent `--gl-a`, which beats the default by specificity rather than by source order. The search overlay sits outside every page, so it recolours itself from `--gl-a` and per-result `data-pg` rules, and the sound button and Home topbar pill borders also key off `data-page`. [index.html](../../index.html#L3331-L3339) [index.html](../../index.html#L3369-L3380) [index.html](../../index.html#L7711-L7713)

## The glass recipe and its controls

Fill, blur and shadow for outer surfaces are set only in the GLASSMORPHISM block: `--gl-fill`, `--gl-blur` (10px, 8px at 560px and below), `--gl-line`, `--gl-hi` and `--gl-drop`, with light-theme values. Nested items get a tint only, never a second blur. The backdrop is a fixed `#gl-bg` layer of four soft shapes coloured by `--gl-a`; it is a direct child of `<body>`, never inside a page, because fixed elements inside transformed pages break. A budget test pins how many `!important` and blur declarations the stylesheet may carry, and a guard test fails on CSS names that match nothing. [index.html](../../index.html#L3328-L3366) [CSS budget spec](../../tests/e2e/css-budget.spec.js) [Dead-surface spec](../../tests/e2e/dead-surface.spec.js)

Visitors can change the look through root attributes written by Appearance: `data-gl` on or off, `data-gls` strength (light, medium, strong: more fill and blur) and `data-glb` backdrop (glow, shapes, plain), driven by the "try the glass" widget. Glass falls back to a solid `--bg2` surface when switched off, when `prefers-reduced-transparency` is set, or when the browser has no `backdrop-filter`; the control then shows itself as unavailable. [index.html](../../index.html#L3393-L3417) [index.html](../../index.html#L7970-L7975)

## Typography

The fonts are self-hosted: latin-subset `woff2` files in `assets/fonts/` (133KB in 7 files), declared with `font-display: swap` in `assets/fonts/fonts.css` and inlined into `index.html`, so no third-party font host is involved and the CSP allows `font-src 'self'` only. Syne (weight 800) is for large display titles (`--display`), Space Grotesk for navigation and headings (`--sans`), Outfit for body text (`--read`), JetBrains Mono for labels (`--mono`), DM Mono for numbers (`--data`), and Cormorant Garamond italic, cut to capitals, for the `V` and `K` initials only. Every family except Cormorant also has a size-matched `* Fallback` face (a local Arial or Courier New with `size-adjust` and ascent/descent overrides) placed right after it in every font stack, so the layout barely shifts while a web font loads; four faces needed for first paint are preloaded. Tests guard the payload, orphaned font files and missing fallbacks. [fonts.css](../../assets/fonts/fonts.css#L1-L14) [index.html](../../index.html#L182-L216) [Fonts README](../../assets/fonts/README.md#L5-L14)

## Resume pages

`prototypes/resume/` holds two standalone A4 pages, `resume.html` (light) and `resume-dark.html`, each with its own palette and print rules (`@page { size: A4; margin: 0 }` and a print block); they load the shared `assets/fonts/fonts.css` but do not consume the portfolio tokens. The older resume versions were removed; `vercel.json` redirects their URLs. [Resume](../../prototypes/resume/resume.html#L22-L40) [Dark resume](../../prototypes/resume/resume-dark.html#L21-L40) [vercel.json](../../vercel.json#L20-L45)

## Changing the design

Adjust the existing custom properties rather than hard-coding colours, and change each file that needs it. Pair foreground, surface and accent changes across both themes. Before editing a CSS property, grep for duplicate selectors at the same specificity, since the later rule wins, and do not add `!important` or a blur declaration without checking the budget spec. A rule scoped to a page must name classes that page has. See [Editing the portfolio](../workflows/editing-the-portfolio.md) and [Application and runtime](../architecture/application-and-runtime.md).
