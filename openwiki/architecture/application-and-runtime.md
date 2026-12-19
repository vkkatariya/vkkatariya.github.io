---
type: "Reference"
title: "Application and runtime"
openwiki_generated: true
verified:
  - by: openwiki/0.9.0
    at: 2026-12-19T18:36:07.811Z
sources:
  - id: openwiki-source-1de6c256af13f424a3e95cbb
    resource: repo://.vercelignore
  - id: openwiki-source-f8d10828394c4129061d5b0e
    resource: repo://index.html
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
  - id: openwiki-source-80d6d699484169983177c202
    resource: repo://tests/e2e/route-attribute.spec.js
generated: { by: "claude-code", at: "2026-12-19T18:36:07.811Z" }
---


# Application and runtime

**Mental model:** one HTML file is the app. Five `.page` elements sit side by side in one document, the active route is an attribute on `<html>`, and four inline scripts build the logic up in a fixed order. There is no framework and no build step: the file that is edited is the file that ships, and `npm run build` is an echo. [package.json](../../package.json#L6-L12)

## Shape

- [`index.html`](../../index.html) (about 8,400 lines) is served at `/`. It holds the markup, an `fonts-css` stylesheet, one main stylesheet, a hidden SVG symbol sprite and the scripts. There is no splash, redirect or intro: `<html data-page="home">` and `#pg-home` is already `active page-visible` in the markup, so every visit and deep link lands on content.
- The pages are `#pg-home`, `#pg-projects`, `#pg-roadmap`, `#pg-about` and `#pg-me`. Switching toggles classes; nothing is fetched. `#pg-me` is a static card pointing at the private gate; real private content is never in the public build. [index.html](../../index.html#L2-L2) [index.html](../../index.html#L3667-L3667) [index.html](../../index.html#L5903-L5904)
- The projects described on the site run elsewhere and are linked, not embedded. A SvelteKit rewrite is planned and not started; any migration has to keep the redirects and the `/` plus `/assets/` URL contract. [README](../../README.md#L145-L148)

## Boot order

```mermaid
flowchart TD
    H["head: glass-restore - Preference Store + Appearance"] --> S["sfx-js - WebAudio adapter"]
    S --> M["markup: 5 pages + sprite"]
    M --> C["vk-core - pure modules, window.VKCore"]
    C --> A["vk-app - wiring, route subscribers, widgets"]
    H -. "paints saved theme + glass before first paint" .-> M
    C -. "module.exports under Node" .-> U["tests/unit via _loader.mjs"]
```

| Script (id) | Job |
|---|---|
| `glass-restore` (head) | Builds the Preference Store and Appearance, restores saved theme and glass before first paint, publishes `window.VKPrefs` and `window.VKAppearance`. |
| `sfx-js` (head) | The WebAudio adapter, published as `window.VKWebAudio`; silent until asked. |
| `vk-core` | Every page-independent module (catalog, search, navigation, overlay, widget host, games, roadmap, sound board); exports as `window.VKCore`, or `module.exports` when Node loads it. |
| `vk-app` | Reads those globals then deletes them from `window`, and does all DOM wiring: sound button, navigation, render functions, route subscribers, search UI, glass widget, playable Home widgets. |

Pass 4 folded the former `main`, `sound-ui`, `glass-controls`, `pz-js` and `lg-js` scripts into `vk-app`. Two Vercel analytics stubs and their deferred scripts also sit in the head. [index.html](../../index.html#L4-L4) [index.html](../../index.html#L3455-L3455) [index.html](../../index.html#L5937-L5937) [index.html](../../index.html#L7024-L7033)

## One route change

```mermaid
sequenceDiagram
    participant U as Visitor
    participant D as click delegation
    participant N as Navigation
    participant S as subscribers (in order)
    participant W as Widget host
    U->>D: click [data-nav] link
    D->>N: navigate(id, syncHash)
    N->>N: push #id on history
    N->>S: 1 data-page on html
    S->>S: 2 show page, fade in next frame
    S->>S: 3 scroll to top
    S->>S: 4 Roadmap animations after settle
    S->>S: 5 nav chrome + aria-current
    S->>S: 6 progress strips
    N->>W: onRoute: pause widgets off Home
```

One delegated `click` handler reads `data-nav` and `data-scroll` instead of inline `onclick`s. In-site links push a `#section` history entry so Back, Forward and reload follow the visible page; scroll-to-item jumps keep the URL. The subscribers are small and ordered on purpose: the root attribute changes first, so CSS can already react when the page is shown. [index.html](../../index.html#L7657-L7706) [index.html](../../index.html#L7708-L7724)

## The attribute is the route

`data-page` on `<html>` is the only place the active page is exposed to CSS. The stylesheet reads `[data-page="…"]` for page accents and the Home topbar pills instead of matching `:has(#pg-x.active)` across the document on every change; a guard spec fails if a `:has()` page matcher comes back. The search dialog uses `data-search` the same way. [index.html](../../index.html#L7657-L7660)

## State and hosting

All state is in the browser (theme, glass choice, sound, roadmap progress, recent searches, a game high score in `localStorage`, nothing in `sessionStorage`); none of it is an access boundary. Vercel serves `vishal-katariya.com` and GitHub Pages mirrors it from the same files, minus whatever `.vercelignore` lists; the private `/me` content is served from a Tailscale-restricted home server and never published on either. See [Hybrid deployment model](deployment-model.md), [Core modules](core-modules.md) and [Mental models](../concepts/mental-models.md). [README](../../README.md#L99-L113) [.vercelignore](../../.vercelignore#L1-L27)
