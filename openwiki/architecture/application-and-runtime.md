---
type: application architecture
title: Application prototype and runtime
description: How the portfolio runs as one self-contained HTML file with ordered inline scripts, a route coordinator that switches sections in place, an intro splash in front of it, and a clear boundary to the planned SvelteKit rewrite.
tags: [application architecture, browser runtime, single-file app, SvelteKit]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-06T20:47:10.280Z
sources:
  - id: openwiki-source-f8d10828394c4129061d5b0e
    resource: repo://index.html
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-c00d0aeb417e6e95db7cab19
    resource: repo://prototypes/portfolio-combined.html
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
  - id: openwiki-source-55831e92f29f8b3e9d43f58b
    resource: repo://vercel.json
generated: { by: "claude-code", at: "2026-12-06T20:47:10.280Z" }
---

# Application prototype and runtime

## Current application shape

The public portfolio is one directly served HTML file, [`prototypes/portfolio-combined.html`](../../prototypes/portfolio-combined.html) (about 8,000 lines). It holds the markup for every section, one large stylesheet, a second small stylesheet for the logo look, and a handful of inline scripts. There is no framework, bundler or application server: the file that is edited is the file that ships, and the npm `build` script is a no-op echo. The separate projects described on the site run on their own private hosts and are linked or described, not embedded. [README](../../README.md#L8-L10) [package.json](../../package.json#L6-L12)

Five sections (`home`, `projects`, `roadmap`, `about`, `me`) exist as sibling `.page` elements in one document. Switching sections toggles classes on them; nothing is fetched. The `me` section is only a static card that points at the private gate; the real private content is never part of the public build. [Portfolio HTML](../../prototypes/portfolio-combined.html#L6266-L6267) [README](../../README.md#L28-L38)

```mermaid
flowchart TD
    Splash["index.html intro splash"] -->|"redirect, hash forwarded"| App["portfolio-combined.html"]
    App --> Head["head scripts: Preference Store, Appearance, WebAudio adapter"]
    Head --> Core["vk-core: pure modules"]
    Core --> Wiring["main script: renders, route effects, search, modal"]
    Wiring --> Widgets["glass-controls, pz-js widgets, lg-js pill glide"]
    Core -. "loaded by" .-> Unit["tests/unit via _loader.mjs"]
```

## Script order and ownership

The scripts run in document order, and later ones depend on globals left by earlier ones:

| Script | Runs | Owns |
|---|---|---|
| `glass-restore` (head) | first | `createPreferenceStore` and `createAppearance`; publishes `window.VKPrefs` and `window.VKAppearance` and paints the saved theme and glass before first paint |
| `sfx-js` (head) | next | `createWebAudioSynth`; publishes `window.VKWebAudio`; makes noise only when asked |
| `vk-core` | after the CSS | the pure modules (catalogue, roadmap, search, dice, route coordinator, overlay stack, games, grid solver, sound board); publishes `window.VKCore` |
| `sound-ui` | after `vk-core` | the sound button, wired to the sound board; publishes `window.VKSound` |
| main script | after that | page wiring: render functions, route subscribers, search UI, topic modal, charts |
| `glass-controls`, `pz-js`, `lg-js` | last | the glass widget, the playful home widgets, and the background pills' scroll glide |

Each of the head scripts and `vk-core` also exports itself with `module.exports` when run under Node, which is how the unit tests load the same code that ships. See [Core modules](core-modules.md). [Portfolio HTML](../../prototypes/portfolio-combined.html#L4-L134) [Portfolio HTML](../../prototypes/portfolio-combined.html#L3840-L3878) [Portfolio HTML](../../prototypes/portfolio-combined.html#L6242-L6248) [Portfolio HTML](../../prototypes/portfolio-combined.html#L7049-L7062)

## Entrypoint and navigation

The root [`index.html`](../../index.html) is not the application; it is an animated intro on the design tokens. It plays for about 0.65 s, fades out, then `location.replace`s to `/prototypes/portfolio-combined`. A recognised section hash (`home`, `projects`, `roadmap`, `about`, `me`) is forwarded to the app, `/#stay` shows the intro without redirecting, a visit already seen in this tab (a `vk-intro` flag in `sessionStorage`) skips the intro, and blocked storage simply means the intro always plays. Reduced motion shortens it. A `<noscript>` meta refresh covers visitors without JavaScript. [index.html](../../index.html#L36-L39) [index.html](../../index.html#L128-L147)

Inside the app, navigation goes through one route coordinator: `showPage(id, opts, then)` delegates to `routeCoordinator.navigate`, which notifies subscribers in order (show the page, scroll, start the Roadmap's animations, switch navigation chrome, update progress strips, and finally dispatch a `vk-route` event that the widget scripts listen to). In-site nav links also push a `#section` history entry, so Back, Forward and reload follow the visible page; jumps that scroll to an item keep the URL. [Portfolio HTML](../../prototypes/portfolio-combined.html#L7644-L7698) [Portfolio HTML](../../prototypes/portfolio-combined.html#L7700-L7727) [Portfolio HTML](../../prototypes/portfolio-combined.html#L7894-L7907)

## Shared styling and browser state

Colour, type and surface tokens are CSS custom properties; dark is the default and the `light` class is set before first paint from the saved choice, with storage access guarded so blocked storage leaves the dark default instead of stopping startup. Appearance (the one writer of theme and glass onto `<html>` and the `theme-color` metas) and the Preference Store are described in [Core modules](core-modules.md). The stylesheet also carries reduced-motion rules and visible focus styling for the common interactive elements. [Portfolio HTML](../../prototypes/portfolio-combined.html#L82-L134) [Portfolio HTML](../../prototypes/portfolio-combined.html#L261-L275)

All state is in the browser: theme, glass choice, sound, roadmap progress, recent searches and a game high score live in `localStorage`, and the intro's visit flag in `sessionStorage`. None of it is an access-control boundary. [Portfolio HTML](../../prototypes/portfolio-combined.html#L10-L80)

## Hosting, tooling and the migration boundary

The site is served as static files: Vercel for `vishal-katariya.com` (clean URLs, redirects and security headers in `vercel.json`) and GitHub Pages as a mirror. Both publish the same set because the Pages workflow deletes everything `.vercelignore` lists before upload. The private `/me` section is served separately from a home server over Tailscale. [README](../../README.md#L100-L113) [vercel.json](../../vercel.json#L1-L95)

Checks are HTML lint, `node:test` unit tests (no browser) and Playwright end-to-end tests; none of them compiles or bundles anything. [package.json](../../package.json#L6-L12) [README](../../README.md#L87-L98)

A SvelteKit rewrite (shared design tokens, typed content, a serverless contact form) is planned and not started. Until it exists the single file is the source of truth for public page composition, theme and navigation, and any migration has to preserve the entry-splash hash forwarding, the extensionless URL contract and the moved-page redirects. [README](../../README.md#L147-L150) [vercel.json](../../vercel.json#L1-L60)

See also [Routes and site map](../concepts/routes-and-site-map.md), [Visual design system](../concepts/design-system.md) and [Editing the portfolio](../workflows/editing-the-portfolio.md).
