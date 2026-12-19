---
type: "Reference"
title: "Mental models"
openwiki_generated: true
verified:
  - by: openwiki/0.9.0
    at: 2026-12-19T18:36:07.811Z
sources:
  - id: openwiki-source-5f219f204b3e870beec929d9
    resource: repo://.github/workflows/pages.yml
  - id: openwiki-source-1de6c256af13f424a3e95cbb
    resource: repo://.vercelignore
  - id: openwiki-source-2708973493eb13b0797ac8af
    resource: repo://homelab-configs/me-tailscale-caddy.conf
  - id: openwiki-source-f8d10828394c4129061d5b0e
    resource: repo://index.html
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-58933130627163267dfe5d87
    resource: repo://tasks/lessons.md
  - id: openwiki-source-83673859e540101063acd6eb
    resource: repo://tests/e2e/css-budget.spec.js
  - id: openwiki-source-b46bc7405033cc37d3dcb36b
    resource: repo://tests/e2e/dead-surface.spec.js
  - id: openwiki-source-536157a0399a62ea4d3aee76
    resource: repo://tests/e2e/playful-widgets.spec.js
  - id: openwiki-source-80d6d699484169983177c202
    resource: repo://tests/e2e/route-attribute.spec.js
  - id: openwiki-source-b3f11f7e818953f422d7bab5
    resource: repo://tests/unit/_loader.mjs
generated: { by: "claude-code", at: "2026-12-19T18:36:07.811Z" }
---


# Mental models

Read this page first; the others expand it. Each model is one rule, the thing that enforces it, and what it means when you edit.

```mermaid
flowchart TB
    E["1 Public edge / private backend"] --> F["2 One file, deep modules"]
    F --> R["3 The route is an attribute"]
    R --> G["5 One glass recipe"]
    G --> C["4 The cascade is a ratchet"]
    F --> P["6 Make the browser do less"]
    C --> T["7 Tests load the shipped code"]
    P --> T
    F --> T
```

## 1. Public edge, private backend

**Rule:** the public site is static files served twice; anything private lives on the home server behind Tailscale, and the portfolio links to it instead of proxying it. **Enforced by** `.vercelignore` (which the Pages workflow also applies) and the network-level gate in the Caddy reference config, not by passwords or client-side checks. **When editing:** a new file that is not part of the public site goes into `.vercelignore`; `#pg-me` stays a static card. [.vercelignore](../../.vercelignore#L1-L30) [Caddy config](../../homelab-configs/me-tailscale-caddy.conf#L6-L24) See [Hybrid deployment model](../architecture/deployment-model.md).

## 2. One file, deep modules

**Rule:** `index.html` is the app and the artifact (no build step), but its logic is a few small-interface modules that take their dependencies in. **Enforced by** `VKCore` and the unit loader that evaluates the same inline scripts under Node. **When editing:** persistence goes through the Preference Store, theme through Appearance, blocking surfaces through the Overlay manager; new page-independent logic is a factory in `vk-core` with a test beside it. Before adding a module, ask the deletion test: would its complexity reappear in many callers if you removed it? [index.html](../../index.html#L6991-L7022) [Unit loader](../../tests/unit/_loader.mjs#L1-L14) See [Core modules](../architecture/core-modules.md).

## 3. The route is an attribute

**Rule:** the active page is `data-page` on `<html>`, written once by the first navigation subscriber; CSS reads it, it never asks the document `:has(#pg-x.active)`. **Enforced by** `route-attribute.spec.js`, which also fails on `:has()` page matchers and on root rules that query the rest of the document. **When editing:** page accents, topbar variants and glow colour are `[data-page]` rules; a new route effect is one more small subscriber, in order. [index.html](../../index.html#L7657-L7660) [route-attribute spec](../../tests/e2e/route-attribute.spec.js#L59-L73) See [Application and runtime](../architecture/application-and-runtime.md).

## 4. The cascade is a ratchet

**Rule:** the stylesheet may shrink but not grow back. **Enforced by** `css-budget` (at most 7 `!important` outside reduced-motion blocks, at most 7 blur declarations, no `html:root:root` patch, no no-op rules) and `dead-surface` (every selector names a class or id that exists). **When editing:** if a rule seems to need `!important`, reorder or scope it; if you delete markup, delete its CSS or the spec says so. [css-budget spec](../../tests/e2e/css-budget.spec.js#L22-L59) [dead-surface spec](../../tests/e2e/dead-surface.spec.js#L19-L57)

## 5. One glass recipe

**Rule:** fill, blur and shadow for every outer surface are set once, in one block; everything else keeps only border, radius and bars. Pop-ups stay mostly solid, nested items get a tint and no second blur, and the fallbacks (glass off, reduced transparency, no `backdrop-filter`) come last so no saved choice beats them. **When editing:** change a `--gl-*` variable, not a card. [index.html](../../index.html#L3209-L3248) [index.html](../../index.html#L3274-L3298) See [Visual design system](design-system.md).

## 6. Make the browser do less

**Rule:** most speed here is work not done. The clock writes text only when it changed (an every-second rewrite became a late largest-paint candidate), the flip board plays Web Animations instead of forcing a layout per cell, the activity grid asks `matchMedia` instead of reading `innerWidth` during parse, grid checks batch all reads before writes, and font preloads follow the viewport. **Enforced by** specs on the font set, the clock's writes and the load-time layout reads. **When editing:** read layout in one batch, write in another; never touch the DOM with a value that has not changed. Local simulations and PageSpeed disagreed on some items, so treat each number as a measurement of one setup. [index.html](../../index.html#L7960-L7960) [index.html](../../index.html#L8008-L8008) [index.html](../../index.html#L7131-L7131) [index.html](../../index.html#L7418-L7431) See [Performance model](../operations/performance-model.md).

## 7. Tests load the shipped code

**Rule:** a unit test evaluates the real `<script id>` out of `index.html`, and guard specs read the real stylesheet, so a test cannot pass against a copy that differs from what ships. **When editing:** write the failing test first; a lesson that cost a regression (a fixed element inside a transformed page, a second writer of the same element) becomes a guard or a note in `tasks/lessons.md`. [tasks/lessons.md](../../tasks/lessons.md#L885-L900) See [Testing and release](../operations/testing-and-release.md) and [Editing the portfolio](../workflows/editing-the-portfolio.md).
