---
type: Reference
title: Core modules (vk-core)
description: The page-independent modules inside index.html (Preference Store, Appearance, Catalog, Search session, Navigation, Overlay manager, Widget host, games, Roadmap progress, Sound board) and how unit tests load the shipped scripts.
tags: [modules, vk-core, unit tests, preference store, navigation, overlay, search]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-07T20:22:03.742Z
sources:
  - id: openwiki-source-f8d10828394c4129061d5b0e
    resource: repo://index.html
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
generated: { by: "claude-code", at: "2026-12-07T20:22:03.742Z" }
---

# Core modules (vk-core)

The app is one HTML file, but its logic is not one tangle. The behaviour that does not need a page is written as small factory functions with injected dependencies, so the same code runs in the browser and under `node --test`. They live in three inline scripts: `glass-restore` (Preference Store and Appearance), `sfx-js` (the WebAudio adapter) and `vk-core` (everything else), and are published as `window.VKPrefs`, `window.VKAppearance`, `window.VKWebAudio` and `window.VKCore`; the main script adds `window.VKNav`, `window.VKOverlay` and `window.VKWidgets` for the instances it creates. Domain terms are defined in [`GLOSSARY.md`](../../GLOSSARY.md); script order is in [Application and runtime](application-and-runtime.md).

```mermaid
flowchart LR
    Storage[("localStorage")] --> Prefs["Preference Store"]
    Prefs --> Appearance
    Prefs --> RoadmapP["Roadmap progress"]
    Prefs --> Board["Sound Board"]
    Synth["synth: WebAudio or recording"] --> Board
    Catalog --> Search["Search session"]
    Roadmap["Roadmap topics + careers"] --> Catalog
    Nav["Navigation"] -->|subscribers| Pages["data-page, page, scroll, chrome"]
    Nav --> Host["Widget host"]
    Appearance -->|subscribe| Host
    Overlays["Overlay manager"] --> Modal["topic modal, search"]
```

## Preference Store

`createPreferenceStore(storage)` is the only code that reads or writes visitor storage. Every read and write is wrapped so a missing, blocked or corrupt store returns a safe default instead of throwing. It exposes typed getters and setters: theme (`vk-theme`, only `light` or `dark`), glass settings (`vk-glass`, validated against a whitelist of `gl`, `gls` and `glb` values), the Blocks high score (`vk-tetris`), sound (`vk-sound`), roadmap progress (`cs-roadmap-progress`, only `true` entries kept) and up to five recent searches (`pf-search-recent`, entries shorter than two characters dropped). [index.html](../../index.html#L9-L80) [Preference Store test](../../tests/unit/preference-store.test.mjs)

## Appearance

`createAppearance(prefs, root, env)` is the one writer of theme and glass onto the root element and the `theme-color` metas. It takes the Preference Store in, keeps the current theme and glass in memory (controls render from `state()`, not from the DOM, and a blocked storage still changes the look), applies `light` as a class and glass as `data-gl`, `data-gls` and `data-glb` attributes, and reports whether glass can be drawn at all (`glassAvailable`). `subscribe(fn)` notifies listeners on theme changes, glass changes and environment changes (the browser adapter wires a `backdrop-filter` support check and a `prefers-reduced-transparency` listener behind it) and returns an unsubscribe; the glass control and the widget host both use it. `restore()` runs in the head so the first paint is already themed. `toggleTheme` calls the shared `api`, so it works as a detached callback. [index.html](../../index.html#L82-L147) [Appearance test](../../tests/unit/appearance.test.mjs#L21-L127)

## Catalog, Search session and Project Dice

The Catalog is the canonical list of public pages and projects. `ROUTES` has five ids and `PUBLIC_PAGES` four; the private `me` page is excluded from every search index twice over (not in `PUBLIC_PAGES`, and `prepareDocs` drops any `me` document). `buildDocs` combines page, project, topic and career-path documents (plus optional extras collected from the page) into the corpus, and a unit test keeps `Catalog.PROJECTS` in step with the project cards in the markup. [index.html](../../index.html#L6005-L6030) [index.html](../../index.html#L6067-L6085) [index.html](../../index.html#L6131-L6165) [Search and dice test](../../tests/unit/search-and-dice.test.mjs#L33-L47)

Search scores tokens against the title and text of each document: exact title token 10, title prefix 6, exact text token 4, text prefix 3, then accent-folded substring matches (2.5 and 1.5), and a one-edit fuzzy match (1) only for tokens of five or more letters. Every query token must score; multi-word queries get a phrase bonus (12 in the title, 6 in the text); a per-type multiplier favours pages and projects; ties keep catalogue order. `markHtml` and `snippet` return escaped HTML with `<mark>` highlights, so the search UI can use `innerHTML` safely. [index.html](../../index.html#L6031-L6130) [Search and dice test](../../tests/unit/search-and-dice.test.mjs)

`createSearchSession` puts the whole query lifecycle behind one interface: filters, `query(q, filter)` returning grouped, capped results (or the page list plus recent searches for an empty query), `moveCursor` that wraps, `setCursor`, and `pick`, which records the query as a recent search through the Preference Store. The search dialog in the main script only renders what the session returns. `createProjectDice` picks a random project that differs from the previous pick when more than one exists, holds a busy lock while a roll runs, and rolls a face from one to six; both take an injectable random source for tests. [index.html](../../index.html#L6166-L6269) [index.html](../../index.html#L6270-L6298)

## Roadmap

The Roadmap module owns the topic list, the career paths and progress. `createProgress(prefs, topics)` keeps its own copy of the saved ticks (so they still count when storage is blocked), merges what another tab saved before every write, and reports `{done, count, total, percent}` where `total` is the length of the topic list, never a hard-coded number. Saved ids that no longer exist are ignored in the count but kept on disk. [index.html](../../index.html#L6999-L7020) [Roadmap test](../../tests/unit/roadmap.test.mjs#L14-L86)

## Navigation and the overlay manager

`createNavigation` answers which page is showing and what follows a change. `navigate(id, opts, then)` rejects unknown ids, notifies subscribers in subscription order with `(id, prev, opts)`, pushes a `#section` history entry when `syncHash` is set, and runs the optional follow-up after a two-frame `settle`; when the page is already showing, the follow-up runs at once and subscribers are not told again. `start()` resolves the initial page from the hash (unknown hashes fall back to Home) and listens for `hashchange`. The main script subscribes one small effect each for the `data-page` attribute, showing the page, scrolling, Roadmap animations, navigation chrome and progress strips. [index.html](../../index.html#L6338-L6390) [index.html](../../index.html#L7634-L7646) [Navigation and overlay test](../../tests/unit/coordinator.test.mjs)

`createOverlayManager` owns every blocking surface (the topic modal and the search dialog register themselves with a spec): it keeps a stack of open overlays with their openers, locks background scrolling through `onLockChange` when the first opens and unlocks when the last closes, shows and hides the surface (`hidden`, `inert` or an open class), traps focus in the top overlay, restores focus to an opener that is still attached, lets Escape dismiss the top overlay through `closeTop`, and runs global shortcuts (Ctrl/Cmd+K, `/`) unless a blocking overlay is on top. [index.html](../../index.html#L6391-L6506) [index.html](../../index.html#L7350-L7357) [Navigation and overlay test](../../tests/unit/coordinator.test.mjs)

## Widgets, games and the grid solver

`createWidgetHost` powers the timed Home widgets: widgets register `pause`, `resume` and `redraw` handlers, the host pauses all of them when the visitor leaves Home or the tab is hidden and resumes them on return, `notifyPlay` pauses every other interactive widget so only one game runs, and an Appearance change triggers `redraw`. It is fed by `nav.subscribe`, the `visibilitychange` event and `Appearance.subscribe`. [index.html](../../index.html#L6506-L6568) [index.html](../../index.html#L7701-L7708)

`createBlocksGame` and `createPongGame` are pure state machines (no DOM, injectable random source and event callback) that report sound events by name; `createBlocksDragTracker` turns pointer movement into discrete moves; the canvas drawing and input stay in the page scripts. `solveCheckerboard` takes measured card rectangles, clusters their left and top coordinates, and alternates an edge treatment by the parity of the column plus row slot, so a wrapped grid alternates correctly at any column count. [index.html](../../index.html#L5981-L6000) [index.html](../../index.html#L6299-L6331) [index.html](../../index.html#L6569-L6711) [Games test](../../tests/unit/games.test.mjs) [Grid test](../../tests/unit/grid-alternation.test.mjs)

## Sound Board and the synth seam

The Sound Board decides when a sound may play; the engine is a swappable synth with `{ready, unlock, play}`. A sound plays only if the board is on, a synth exists and is ready, the page is not hidden, the name is in the fixed vocabulary, and the per-name gap has passed (28 ms by default, longer for the frequent move, wall, hit and rotate sounds). The browser adapter `createWebAudioSynth` generates 8-bit voices from oscillators and filtered noise, with no audio files, and creates its `AudioContext` only on the first user gesture. `createRecordingSynth` is the test double. `sound-ui` wires the board to a floating button (hidden off Home and while search is open) and a gesture hook, and a host can put its own synth on `window.VKSynth` before it runs. The on/off choice is saved through the Preference Store. [index.html](../../index.html#L7021-L7060) [index.html](../../index.html#L3577-L3615) [index.html](../../index.html#L7093-L7106) [Sound test](../../tests/unit/sound.test.mjs)

## How tests reach these modules

`loadInlineScript(id)` in `tests/unit/_loader.mjs` reads `index.html`, extracts `<script id="...">`, and evaluates it as a function with a fake `module`, which is why each script exports itself under Node. The tests therefore exercise exactly what ships. See [Testing and release](../operations/testing-and-release.md). [Unit loader](../../tests/unit/_loader.mjs#L1-L14)

## Extending

Put new page-independent behaviour in `vk-core` as a factory that takes its dependencies (storage, a synth, a random source) and add a `*.test.mjs` beside the others; keep DOM wiring in the main script. Anything that persists goes through the Preference Store; anything that changes theme or glass goes through Appearance; anything that blocks the page goes through the Overlay manager. See [Editing the portfolio](../workflows/editing-the-portfolio.md).
