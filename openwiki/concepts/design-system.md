---
type: "Reference"
title: "Visual design system"
openwiki_generated: true
verified:
  - by: openwiki/0.9.0
    at: 2026-12-06T20:47:10.280Z
sources:
  - id: openwiki-source-f8d10828394c4129061d5b0e
    resource: repo://index.html
  - id: openwiki-source-c00d0aeb417e6e95db7cab19
    resource: repo://prototypes/portfolio-combined.html
  - id: openwiki-source-eac8842841e0eba9e400dd52
    resource: repo://prototypes/resume/resume-dark.html
  - id: openwiki-source-18b3e09543d9aec927479a89
    resource: repo://prototypes/resume/resume.html
generated: { by: "claude-code", at: "2026-12-06T20:47:10.280Z" }
---


# Visual design system

The site has a consistent look, but it is implemented as page-local CSS rather than one shared stylesheet. The intro splash ([`index.html`](../../index.html)), the combined app ([`portfolio-combined.html`](../../prototypes/portfolio-combined.html)) and the two resume pages each declare their own tokens in embedded `<style>` blocks, so changing a token in one file does not change the others; consistency is a convention, not a build-time guarantee. [index.html](../../index.html#L51-L70) [Portfolio HTML](../../prototypes/portfolio-combined.html#L166-L200)

## Layers, by purpose

| Layer | Used for | Technique |
|---|---|---|
| Light glassmorphism | the navbar pill and every outer card | one recipe at the end of the stylesheet: translucent fill, `backdrop-filter: blur() saturate(1.2)`, an inset hairline and a soft drop shadow, with a glow behind from `#gl-bg` |
| The logo look | Home | steel blue and champagne taken from the V/K logo, in a second stylesheet (`lg-css`) |
| NeoPOP | calls to action, project cards | an offset 3D shadow in plain CSS (`--np-off`) |
| NothingOS | labels and data widgets | mono labels, dot markers, uppercase tracking |

## Tokens and themes

The combined app defines the full palette on `:root`: layered backgrounds (`--bg` to `--bg4`), text levels (`--w` to `--w30`), translucent whites, an accent, nine hue colours (blue, teal, cyan, indigo, purple, pink, orange, lime, sand), status colours, shadow and scrim, and glass-surface values. Dark is the default. The light palette applies through the `light` class on `<html>` (what the toggle and the tests use) or `data-theme="light"`; the OS-driven light block only applies under the opt-in `data-theme="auto"`, so visitors whose OS prefers light still get dark unless they choose otherwise. Appearance writes the class and the `theme-color` metas; see [Core modules](../architecture/core-modules.md). [Portfolio HTML](../../prototypes/portfolio-combined.html#L170-L231)

The intro splash carries only the subset it needs (background, text, a golden accent, shadow, display and mono fonts, easing curves) with matching dark and light values; it reads the saved theme itself and adds `html.light` only when the saved value is `light`. Its accent and a faint accent glow (`#gl-bg`) match the portfolio's glass backdrop. [index.html](../../index.html#L51-L82)

## One accent per page

Pages are graphite plus one accent: `--c-home`, `--c-projects` (lime), `--c-about` (orange) and `--c-roadmap` (a sand grey, with a darker light-theme value). Each page element points every hue token (`--blue`, `--teal`, … `--acc`, `--h`) at its own `--pc`, so existing `.hue-*` classes collapse to the page colour, and each theme has a darker variant so text keeps contrast. Home's accent starts as sand but the logo look overrides `--c-home` with steel blue (`#B4CBE3` dark, `#2F5272` light) and adds `--lg-steel` and `--lg-warm`. The search overlay sits outside every page, so it recolours itself from `--gl-a` (the active page's accent) and per-result `data-pg` rules. [Portfolio HTML](../../prototypes/portfolio-combined.html#L3531-L3572) [Portfolio HTML](../../prototypes/portfolio-combined.html#L3718-L3722) [Portfolio HTML](../../prototypes/portfolio-combined.html#L3627-L3640)

## The glass recipe and its controls

Fill, blur and shadow for outer surfaces are set only in the GLASSMORPHISM block: `--gl-fill`, `--gl-blur` (10px, 8px at 560px and below), `--gl-line`, `--gl-hi` and `--gl-drop`, with light-theme values. Nested items get a tint only, never a second blur. The backdrop is a fixed `#gl-bg` layer of four soft shapes coloured by `--gl-a`; it is a direct child of `<body>`, never inside a page, because fixed elements inside transformed pages break. [Portfolio HTML](../../prototypes/portfolio-combined.html#L3591-L3625)

Visitors can change the look through root attributes written by Appearance: `data-gl` on or off, `data-gls` strength (light, medium, strong: more fill and blur) and `data-glb` backdrop (glow, shapes, plain). Glass falls back to a solid `--bg2` surface when switched off, when `prefers-reduced-transparency` is set, or when the browser has no `backdrop-filter`; the control then shows itself as unavailable. [Portfolio HTML](../../prototypes/portfolio-combined.html#L3656-L3680) [Portfolio HTML](../../prototypes/portfolio-combined.html#L7911-L7916)

## Typography

The app loads fonts from Google Fonts with system fallbacks: Syne for large display titles (`--display`), Space Grotesk for navigation and headings (`--sans`), Outfit for body text (`--read`), JetBrains Mono for labels (`--mono`), DM Mono for numbers (`--data`), and Cormorant Garamond italic for the `V` and `K` initials only. The splash loads only Cormorant Garamond, JetBrains Mono and Syne for its wordmark, role label and initials. [Portfolio HTML](../../prototypes/portfolio-combined.html#L190-L195) [index.html](../../index.html#L50-L50)

## Resume pages

`prototypes/resume/` holds two standalone A4 pages, `resume.html` (light) and `resume-dark.html`, each with its own palette, its own font links and print rules (`@page { size: A4; margin: 0 }` and a print block). They do not consume the portfolio tokens. The older resume versions were removed; `vercel.json` redirects their URLs. [Resume](../../prototypes/resume/resume.html#L26-L48) [Dark resume](../../prototypes/resume/resume-dark.html#L25-L45) [vercel.json](../../vercel.json#L40-L70)

## Changing the design

Adjust the existing custom properties rather than hard-coding colours, and change each file that needs it. Pair foreground, surface and accent changes across both themes. Before editing a CSS property, grep for duplicate selectors at the same specificity, since the later rule wins. Keep `html:root` selectors in the logo-look sheet at the same specificity as before. See [Editing the portfolio](../workflows/editing-the-portfolio.md) and [Application and runtime](../architecture/application-and-runtime.md).
