---
type: concept
title: Visual design system
description: Shared visual conventions and their implementations across the portfolio entry screen, combined portfolio, and standalone resume variants. Explains the token overlap, theme behavior, typography, layout, and where the pages diverge rather than sharing a stylesheet.
tags: [design-system, css, typography, themes, portfolio]
verified:
  - by: openwiki/0.9.0
    at: 2026-11-12T14:54:45.447Z
sources:
  - id: openwiki-source-f8d10828394c4129061d5b0e
    resource: repo://index.html
  - id: openwiki-source-c00d0aeb417e6e95db7cab19
    resource: repo://prototypes/portfolio-combined.html
  - id: openwiki-source-221fbb4f7c039d641575d9f1
    resource: repo://prototypes/resume/resume-v1.html
  - id: openwiki-source-18b3e09543d9aec927479a89
    resource: repo://prototypes/resume/resume.html
generated: { by: "openwiki/0.9.0", at: "2026-11-12T14:54:45.447Z" }
---

# Visual design system

The site has a recognizable shared visual language, but it is implemented in page-local CSS rather than a common stylesheet. The root [`index.html`](../../index.html) splash and [`portfolio-combined.html`](../../prototypes/portfolio-combined.html) each declare their own token sets in embedded `<style>` blocks. Resume documents under `prototypes/resume/` are separate HTML variants with their own CSS and, in some versions, their own palettes. Consequently, changing a token in one file does not update the others; visual consistency is a coordination convention, not a build-time guarantee.

## Portfolio palette and theme

The combined portfolio defines the fullest palette: dark defaults in `:root`, a light palette for `html.light` and `:root[data-theme="light"]`, and an explicit dark override for `:root[data-theme="dark"]`. An opt-in `data-theme="auto"` selector applies system light colors only under `prefers-color-scheme: light`; an unconfigured visitor remains dark by default. The palette includes layered background values (`--bg` through `--bg4`), text contrast levels (`--w` through `--w30`), translucent surfaces, an accent, a set of hue colors, semantic status colors, shadows, scrims, and glass-surface values. Theme variants update these together, including `color-scheme`.

The entry page deliberately carries only the subset it needs. Its defaults match the combined page for background, primary and muted text, translucent white, accent and hue colors, shadow, display and monospace font stacks, and easing curves. It omits the combined page's extra surface, semantic, and glass tokens. Its light values parallel the combined light palette for shared colors. This overlap is useful when tuning a paired experience, but it is duplicated source, not imported configuration.

The combined portfolio uses the dark default and supports class/data-attribute theme selection; its CSS also documents the auto mode as opt-in. The splash reads `localStorage` key `vk-theme` before rendering and adds `html.light` only when the saved value is `light`; it does not independently offer a theme selector. It tolerates blocked storage and stays dark in that case. The splash also declares matching theme-color metadata and updates metadata at DOM ready according to the same stored choice.

## Typography and composition

The portfolio pages load display and reading families from Google Fonts with system fallbacks. The combined page establishes `--display` as Syne with Space Grotesk/system fallbacks, `--sans` as Space Grotesk, `--read` as Outfit, and `--mono` as JetBrains Mono; `--data` uses DM Mono. Cormorant Garamond supplies italic display accents. The splash narrows this to Syne/Space Grotesk for its wordmark, JetBrains Mono for the uppercase role label, and Cormorant Garamond for the initials. This entry layout is a centered, viewport-filling stage over a fixed dotted radial-gradient texture, with a compact logo, wordmark, role and animated progress hairline.

The combined portfolio is a long-form responsive page rather than a centered splash: it establishes a 16px Space Grotesk body, 1.6 line-height, smooth scrolling, and hidden horizontal overflow. Its comments note that some fixed-height tiles intentionally retain normal line height pending a later rebuild, illustrating that local layout constraints can override broad typography rules. Hue classes set a component-level `--h` from the palette, allowing shared components to derive tinted fills, borders and icons without hard-coding each hue.

## Resume variants and practical boundary

The resume HTML files are standalone variants, not consumers of the portfolio token declarations. For example, `resume.html` and `resume-v1.html` declare a light, warm-neutral palette (`--bg: #F0F0EE`, white and near-white surfaces), while `resume-v1.html` additionally provides dark values inside a system dark-preference media query. This differs from the portfolio's dark-first palette and explicit class/data-driven theme controls. Treat each resume file as its own design artifact: inspect its palette and typography before applying portfolio changes, and update related variants deliberately if consistency is intended.

There is no shared CSS package or token-generation step evident in these pages. The safest extension point is the page's existing custom properties: add or adjust a token in each relevant document and verify both its theme variants and consumers. Keep foreground, surface, accent and semantic-color contrast paired across themes; do not assume changing `--bg` alone produces a complete theme. For the splash, preserve its localStorage failure fallback and reduced-motion behavior when editing animated presentation.

See [Application and Runtime](../architecture/application-and-runtime.md) for page entry and runtime behavior, and [Editing the Portfolio](../workflows/editing-the-portfolio.md) for the editing workflow.
