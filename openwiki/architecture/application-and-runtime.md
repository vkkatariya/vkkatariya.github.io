---
type: application architecture
title: Application and runtime
description: How the portfolio runs as one self-contained index.html served at /, with ordered inline scripts, a navigation module that switches sections in place and writes the active page on the root element, and a clear boundary to the planned SvelteKit rewrite.
tags: [application architecture, browser runtime, single-file app, SvelteKit]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-07T20:22:03.742Z
sources:
  - id: openwiki-source-f8d10828394c4129061d5b0e
    resource: repo://index.html
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
  - id: openwiki-source-55831e92f29f8b3e9d43f58b
    resource: repo://vercel.json
generated: { by: "claude-code", at: "2026-12-07T20:22:03.742Z" }
---

# Application and runtime

## Current application shape

The public portfolio is one directly served HTML file, [`index.html`](../../index.html) (about 8,100 lines), served at `/`. It holds the markup for every section, one large stylesheet, a second small stylesheet for the logo look (`lg-css`), the inlined `@font-face` rules and a handful of inline scripts. There is no framework, bundler or application server: the file that is edited is the file that ships, and the npm `build` script is a no-op echo. The separate projects described on the site run on their own private hosts and are linked or described, not embedded. There is no splash page, redirect or intro: `/` is the app with Home active from the first paint. [README](../../README.md#L8-L10) [package.json](../../package.json#L6-L12)

Five sections (`home`, `projects`, `roadmap`, `about`, `me`) exist as sibling `.page` elements in one document. Switching sections toggles classes on them; nothing is fetched. The `me` section is only a static card that points at the private gate; the real private content is never part of the public build. [index.html](../../index.html#L3711-L3713) [README](../../README.md#L28-L38)

```mermaid
flowchart TD
    Doc["index.html at /, data-page=home in the markup"] --> Head["head scripts: Preference Store, Appearance, WebAudio adapter"]
    Head --> Core["vk-core: pure modules"]
    Core --> Wiring["main script: renders, route subscribers, search, modal"]
    Wiring --> Widgets["glass-controls, pz-js widgets, lg-js pill glide"]
    Wiring -->|"nav.subscribe"| Attr["data-page on html: CSS reads it"]
    Core -. "loaded by" .-> Unit["tests/unit via _loader.mjs"]
```

## Script order and ownership

The scripts run in document order, and later ones depend on globals left by earlier ones:

| Script | Runs | Owns |
|---|---|---|
| `glass-restore` (head) | first | `createPreferenceStore` and `createAppearance`; publishes `window.VKPrefs` and `window.VKAppearance` and paints the saved theme and glass before first paint |
| `sfx-js` (head) | next | `createWebAudioSynth`; publishes `window.VKWebAudio`; makes noise only when asked |
| `vk-core` | after the CSS | the pure modules (catalogue, roadmap, search, dice, navigation, overlay manager, widget host, games, grid solver, sound board); publishes `window.VKCore` |
| `sound-ui` | after `vk-core` | the sound button, wired to the sound board |
| main script | after that | page wiring: render functions, route subscribers, search UI, topic modal, charts |
| `glass-controls`, `pz-js`, `lg-js` | last | the glass widget, the playful home widgets, and the background pills' scroll glide |

Each of the head scripts and `vk-core` also exports itself with `module.exports` when run under Node, which is how the unit tests load the same code that ships. See [Core modules](core-modules.md). [index.html](../../index.html#L4-L147) [index.html](../../index.html#L3577-L3615) [index.html](../../index.html#L5981-L6000) [index.html](../../index.html#L7089-L7106)

## Entrypoint and navigation

There is no entry page in front of the app. The `<html>` element starts with `data-page="home"` and the Home section is `active` in the markup, so a visitor, a deep link or a reload lands on content with no overlay or redirect. [index.html](../../index.html#L1-L2) [index.html](../../index.html#L3711-L3713)

Navigation goes through one module, `createNavigation`: `showPage(id, opts, then)` delegates to `nav.navigate`, which sets the active id and notifies subscribers in order. The main script subscribes, in this order, to (1) write the active page on the root as `data-page`, (2) show the page and fade it in, (3) scroll to the top unless the caller keeps the position, (4) start the Roadmap's animated elements, (5) switch the navigation chrome (the Roadmap has its own top bar) and `aria-current`, and (6) update progress strips. The widget host also subscribes through `nav.subscribe`. In-site nav links push a `#section` history entry (`syncHash`), so Back, Forward and reload follow the visible page; jumps that scroll to an item keep the URL; an unknown hash is ignored. [index.html](../../index.html#L6338-L6390) [index.html](../../index.html#L7634-L7646) [index.html](../../index.html#L7711-L7760)

The `data-page` attribute is the one place the active page is exposed to CSS. The stylesheet reads `[data-page="…"]` (for page accents, the Home topbar pills and the Roadmap button lift) instead of matching `:has(#pg-x.active)` across the document after every change, and the search dialog sets a `data-search` attribute the same way so the sound button steps aside while it is open. [index.html](../../index.html#L7711-L7713) [index.html](../../index.html#L3570-L3574)

## Shared styling and browser state

Colour, type and surface tokens are CSS custom properties; dark is the default and the `light` class is set before first paint from the saved choice, with storage access guarded so blocked storage leaves the dark default instead of stopping startup. Appearance (the one writer of theme and glass onto `<html>` and the `theme-color` metas) and the Preference Store are described in [Core modules](core-modules.md). The stylesheet also carries reduced-motion rules and visible focus styling for the common interactive elements. [index.html](../../index.html#L82-L147)

All state is in the browser: theme, glass choice, sound, roadmap progress, recent searches and a game high score live in `localStorage`. Nothing is stored in `sessionStorage` any more, and none of it is an access-control boundary. [index.html](../../index.html#L9-L80) [index.html](../../index.html#L129-L135)

## Hosting, tooling and the migration boundary

The site is served as static files: Vercel for `vishal-katariya.com` (apex is canonical, `www` redirects to it; clean URLs, redirects, security headers and cache headers in `vercel.json`) and GitHub Pages as a mirror. Both publish the same set because the Pages workflow deletes everything `.vercelignore` lists before upload. Because the app is `index.html` and the assets are in `assets/`, no rewrite is needed and the Pages mirror serves the same paths. The private `/me` section is served separately from a home server over Tailscale. [README](../../README.md#L99-L113) [vercel.json](../../vercel.json#L1-L125)

Checks are HTML lint, `node:test` unit tests (no browser) and Playwright end-to-end tests; none of them compiles or bundles anything. The resume is an independent static HTML surface under `prototypes/resume/`, and the site has no application backend. [package.json](../../package.json#L6-L12) [README](../../README.md#L86-L98)

A SvelteKit rewrite (shared design tokens, typed content, a serverless contact form) is planned and not started. Until it exists the single file is the source of truth for public page composition, theme and navigation, and any migration has to preserve the extensionless URL contract and the redirects from the moved pages (the old `/prototypes/portfolio-combined` and `/prototypes/assets/*` URLs go permanently to `/` and `/assets/`). [README](../../README.md#L145-L148) [vercel.json](../../vercel.json#L1-L20)

See also [Routes and site map](../concepts/routes-and-site-map.md), [Design system](../concepts/design-system.md) and [Editing the portfolio](../workflows/editing-the-portfolio.md).
