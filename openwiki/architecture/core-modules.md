---
type: "Reference"
title: "Core modules"
openwiki_generated: true
verified:
  - by: openwiki/0.9.0
    at: 2026-12-19T18:36:07.811Z
sources:
  - id: openwiki-source-f8d10828394c4129061d5b0e
    resource: repo://index.html
  - id: openwiki-source-487b28a029edcfe1e7c016b0
    resource: repo://tasks/DEVLOG.md
  - id: openwiki-source-b3f11f7e818953f422d7bab5
    resource: repo://tests/unit/_loader.mjs
  - id: openwiki-source-bd428559fea5f8558a42ec5a
    resource: repo://tests/unit/appearance.test.mjs
  - id: openwiki-source-af182b192777d15a5db9aadc
    resource: repo://tests/unit/coordinator.test.mjs
  - id: openwiki-source-d4f425f433866632842bb683
    resource: repo://tests/unit/games.test.mjs
  - id: openwiki-source-836a1ba71a1f84a8c3a8957b
    resource: repo://tests/unit/grid-alternation.test.mjs
  - id: openwiki-source-07f9a5cd54b341bff8520a7b
    resource: repo://tests/unit/preference-store.test.mjs
  - id: openwiki-source-faaea58d46c00901c1d3f14e
    resource: repo://tests/unit/roadmap.test.mjs
  - id: openwiki-source-741f51f36d9bf9fb79039ba3
    resource: repo://tests/unit/search-and-dice.test.mjs
  - id: openwiki-source-758bc761ed51fab670e633c5
    resource: repo://tests/unit/sound.test.mjs
generated: { by: "claude-code", at: "2026-12-19T18:36:07.811Z" }
---


# Core modules

**Mental model:** the page-independent logic is a handful of *deep* modules: factory functions with injected dependencies (storage, a synth, a random source, a hash adapter), a small interface and a lot behind it. Because they take their dependencies in, the same code runs in the browser and under `node --test`; the DOM wiring stays in `vk-app`. Domain terms are in [`GLOSSARY.md`](../../GLOSSARY.md); script order is in [Application and runtime](application-and-runtime.md).

They live in three inline scripts: `glass-restore` (Preference Store, Appearance), `sfx-js` (the WebAudio adapter) and `vk-core` (everything else, published as `window.VKCore`). [index.html](../../index.html#L4-L4) [index.html](../../index.html#L3455-L3455) [index.html](../../index.html#L5937-L5937)

```mermaid
flowchart LR
    LS[("localStorage")] --> P["Preference Store"]
    P --> A["Appearance"]
    P --> R["Roadmap progress"]
    P --> SB["Sound board"]
    Syn["synth: WebAudio or recording"] --> SB
    Cat["Catalog + Roadmap data"] --> S["Search session"]
    P --> S
    N["Navigation"] --> W["Widget host"]
    A --> W
    O["Overlay manager"] --> UI["topic modal, search dialog"]
    S --> UI
    N --> UI2["route effects in vk-app"]
```

## The modules at a glance

| Module | Owns | Interface (what a caller learns) | Unit test |
|---|---|---|---|
| Preference Store | every read and write of visitor storage; safe defaults when storage is blocked or corrupt | typed getters and setters for theme, glass, Blocks score, sound, roadmap progress, recent searches | `preference-store` |
| Appearance | the only writer of theme and glass onto `<html>` and the `theme-color` metas | `restore`, `toggleTheme`, `setGlass`, `state`, `subscribe` | `appearance` |
| Catalog | the public page and project lists; the private `me` page is excluded from search twice | `ROUTES`, `PUBLIC_PAGES`, `PROJECTS`, `buildDocs` | `search-and-dice` |
| Search session | the whole query lifecycle: filters, scoring, grouping, cursor, recents | `query`, `setFilter`, `moveCursor`, `setCursor`, `pick` | `search-and-dice` |
| Project dice | a non-repeating random project and a busy lock while it rolls | `startRoll`, `finishRoll`, `cancel`, `getState` | `search-and-dice` |
| Navigation | which page shows and what follows a change | `navigate`, `subscribe`, `start` | `coordinator` |
| Overlay manager | every blocking surface: stack, scroll lock, focus trap, Escape, shortcuts | `register`, `open`, `close`, `closeTop`, `addShortcut`, `handleKeydown` | `coordinator` |
| Widget host | pausing timed Home widgets and redrawing them | `register`, `notifyPlay`, `isActive` | `games` |
| Blocks, Pong, drag tracker | pure game state machines and pointer gesture classification | state in, sound event names out | `games` |
| Roadmap progress | topic ticks and the percent, derived from the topic list | `read`, `set`, `total` | `roadmap` |
| Sound board | the policy for when a sound may play; the engine is a swappable synth | `play`, `set`, `toggle`, `subscribe` | `sound` |
| Grid alternation | checkerboard edge treatment from measured rectangles | `solveCheckerboard` | `grid-alternation` |

Under it all, `loadInlineScript(id)` in `tests/unit/_loader.mjs` reads `index.html`, extracts `<script id="…">` and evaluates it with a fake `module`, so the tests exercise exactly what ships. [Unit loader](../../tests/unit/_loader.mjs#L1-L14) [index.html](../../index.html#L6991-L7022)

## Behaviour worth knowing

- **Preference Store** is the only code that touches storage; if storage throws or is blocked it returns safe defaults, so a blocked store changes nothing but persistence. Keys are typed and validated (glass against an allow-list, the Blocks score clamped to a non-negative integer, recent searches capped at five). [index.html](../../index.html#L9-L80) [Preference Store test](../../tests/unit/preference-store.test.mjs#L24-L53)
- **Appearance** keeps theme and glass in memory too, so controls render from `state()` and a blocked storage still changes the look; `restore()` runs in the head so the first paint is already themed. [index.html](../../index.html#L85-L146) [Appearance test](../../tests/unit/appearance.test.mjs#L30-L96)
- **Search** requires every query token to score: exact title token 10, title prefix 6, exact text 4, text prefix 3, accent-folded substring 2.5 and 1.5, one-edit fuzzy 1 (tokens of five or more letters). Multi-word queries add a phrase bonus (12 in the title, 6 in the text) and a per-type multiplier favours pages and projects. Highlights and snippets come back as escaped HTML, so the UI can use `innerHTML`. The `me` page is dropped both by `PUBLIC_PAGES` and by `prepareDocs`. [index.html](../../index.html#L6013-L6060) [index.html](../../index.html#L5961-L5962) [Search test](../../tests/unit/search-and-dice.test.mjs#L54-L96)
- **Navigation** rejects unknown ids, notifies subscribers in subscription order with `(id, prev, opts)`, can push a `#section` history entry, and runs an optional follow-up after a two-frame settle; when the page is already showing, only the follow-up runs. [index.html](../../index.html#L6288-L6345) [Navigation test](../../tests/unit/coordinator.test.mjs#L8-L61)
- **Overlay manager** keeps a stack of open overlays with their openers, locks background scroll when the first opens and unlocks when the last closes, traps focus in the top one, restores focus to an opener that is still attached, and runs global shortcuts (Ctrl/Cmd+K, `/`) only when no blocking overlay is on top. [index.html](../../index.html#L6347-L6454) [Overlay test](../../tests/unit/coordinator.test.mjs#L62-L180)
- **Widget host** pauses every registered timed widget when the visitor leaves Home or the tab is hidden and resumes them on return, pauses other interactive widgets when one starts playing, and asks widgets to redraw on an Appearance change. [index.html](../../index.html#L6455-L6506) [Widget host test](../../tests/unit/games.test.mjs#L91-L142)
- **Roadmap progress** keeps its own copy of ticks so they count when storage is blocked, merges ticks another tab saved before each write, derives the total from the topic list, and ignores but preserves saved ids that no longer exist. [index.html](../../index.html#L6936-L6956) [Roadmap test](../../tests/unit/roadmap.test.mjs#L25-L72)
- **Sound board** plays a sound only if it is on, a synth exists and is ready, the page is visible, the name is in the fixed vocabulary and the per-name gap has passed (28 ms by default, longer for the frequent Blocks and Pong sounds). The WebAudio adapter creates its `AudioContext` on the first user gesture; tests pass a recording synth. [index.html](../../index.html#L6958-L6990) [Sound test](../../tests/unit/sound.test.mjs#L34-L103)
- **Grid alternation** clusters measured left and top coordinates and alternates by column-plus-row parity, so a wrapped grid alternates correctly at any column count. [index.html](../../index.html#L5939-L5955) [Grid test](../../tests/unit/grid-alternation.test.mjs#L8-L30)

## Why these are modules (the deletion test)

Delete the Preference Store and every caller grows its own try/catch around storage; delete Navigation and route handling spreads across every click handler. Complexity reappears in many places, so each earns its place. The seams are real because two things already vary across them: storage (browser or fake), the synth (WebAudio or recording), the hash adapter and the random source. Pass 4 removed what nothing varied across: orphan overlay options, `window.VKOverlay` and the old `Appearance.watchGlass` observer, replaced by one `subscribe` seam ([DEVLOG](../../tasks/DEVLOG.md#L7-L15)). See [Mental models](../concepts/mental-models.md).

## Extending

Put new page-independent behaviour in `vk-core` as a factory that takes its dependencies and add a `*.test.mjs` beside the others; keep DOM wiring in `vk-app`. Anything that persists goes through the Preference Store, anything that changes theme or glass through Appearance, anything that blocks the page through the Overlay manager. See [Editing the portfolio](../workflows/editing-the-portfolio.md) and [Testing and release](../operations/testing-and-release.md).
