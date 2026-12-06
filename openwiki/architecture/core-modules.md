---
type: "Reference"
title: "Core modules (vk-core)"
openwiki_generated: true
verified:
  - by: openwiki/0.9.0
    at: 2026-12-06T20:47:10.280Z
sources:
  - id: openwiki-source-c00d0aeb417e6e95db7cab19
    resource: repo://prototypes/portfolio-combined.html
  - id: openwiki-source-b3f11f7e818953f422d7bab5
    resource: repo://tests/unit/_loader.mjs
  - id: openwiki-source-bd428559fea5f8558a42ec5a
    resource: repo://tests/unit/appearance.test.mjs
  - id: openwiki-source-af182b192777d15a5db9aadc
    resource: repo://tests/unit/coordinator.test.mjs
  - id: openwiki-source-d4f425f433866632842bb683
    resource: repo://tests/unit/games.test.mjs
  - id: openwiki-source-07f9a5cd54b341bff8520a7b
    resource: repo://tests/unit/preference-store.test.mjs
  - id: openwiki-source-faaea58d46c00901c1d3f14e
    resource: repo://tests/unit/roadmap.test.mjs
  - id: openwiki-source-741f51f36d9bf9fb79039ba3
    resource: repo://tests/unit/search-and-dice.test.mjs
  - id: openwiki-source-758bc761ed51fab670e633c5
    resource: repo://tests/unit/sound.test.mjs
generated: { by: "claude-code", at: "2026-12-06T20:47:10.280Z" }
---


# Core modules (vk-core)

The app is one HTML file, but its logic is not one tangle. The behaviour that does not need a page is written as small factory functions with injected dependencies, so the same code runs in the browser and under `node --test`. They live in three inline scripts: `glass-restore` (Preference Store and Appearance), `sfx-js` (the WebAudio adapter) and `vk-core` (everything else), and are published as `window.VKPrefs`, `window.VKAppearance`, `window.VKWebAudio` and `window.VKCore`. Domain terms are defined in [`GLOSSARY.md`](../../GLOSSARY.md); script order is in [Application and runtime](application-and-runtime.md).

```mermaid
flowchart LR
    Storage[("localStorage")] --> Prefs["Preference Store"]
    Prefs --> Appearance
    Prefs --> RoadmapP["Roadmap progress"]
    Prefs --> Board["Sound Board"]
    Synth["synth: WebAudio or recording"] --> Board
    Catalog --> Search["SearchEngine"]
    Roadmap["Roadmap topics + careers"] --> Catalog
    Coordinator["Route coordinator"] -->|subscribers| Pages["page, scroll, chrome, widgets"]
    Overlays["Overlay stack"] --> Modal["topic modal, search"]
```

## Preference Store

`createPreferenceStore(storage)` is the only code that reads or writes visitor storage (apart from the intro splash, which reads the theme and its own visit flag directly). Every read and write is wrapped so a missing, blocked or corrupt store returns a safe default instead of throwing. It exposes typed getters and setters: theme (`vk-theme`, only `light` or `dark`), glass settings (`vk-glass`, validated against a whitelist of `gl`, `gls` and `glb` values), the Blocks high score (`vk-tetris`), sound (`vk-sound`), roadmap progress (`cs-roadmap-progress`, only `true` entries kept) and up to five recent searches (`pf-search-recent`, entries shorter than two characters dropped). [Portfolio HTML](../../prototypes/portfolio-combined.html#L6-L80) [Preference Store test](../../tests/unit/preference-store.test.mjs)

## Appearance

`createAppearance(prefs, root, env)` is the one writer of theme and glass onto the root element and the `theme-color` metas. It takes the Preference Store in, keeps the current theme and glass in memory (controls render from `state()`, not from the DOM, and a blocked storage still changes the look), applies `light` as a class and glass as `data-gl`, `data-gls` and `data-glb` attributes, and reports whether glass can be drawn at all (`glassAvailable`). The browser adapter wires in the metas, a `backdrop-filter` support check and a `prefers-reduced-transparency` listener; `restore()` runs in the head so the first paint is already themed. `toggleTheme` calls the shared `api`, so it works as a detached callback. [Portfolio HTML](../../prototypes/portfolio-combined.html#L82-L134) [Appearance test](../../tests/unit/appearance.test.mjs#L21-L121)

## Catalog, Search and Project Dice

The Catalog is the canonical list of public pages and projects. `ROUTES` has five ids and `PUBLIC_PAGES` four; the private `me` page is excluded from every search index twice over (not in `PUBLIC_PAGES`, and `prepareDocs` drops any `me` document). `buildDocs` combines page, project, topic and career-path documents (plus optional extras collected from the page) into the corpus. [Portfolio HTML](../../prototypes/portfolio-combined.html#L6266-L6289) [Portfolio HTML](../../prototypes/portfolio-combined.html#L6325-L6341) [Portfolio HTML](../../prototypes/portfolio-combined.html#L6389-L6422)

SearchEngine scores tokens against the title and text of each document: exact title token 10, title prefix 6, exact text token 4, text prefix 3, then accent-folded substring matches, and a one-edit fuzzy match only for tokens of five or more letters. Every query token must score; multi-word queries get a phrase bonus (12 in the title, 6 in the text); a per-type multiplier favours pages and projects; ties keep catalogue order. `mark` and `snippet` return escaped HTML with `<mark>` highlights, so the search UI can use `innerHTML` safely. [Portfolio HTML](../../prototypes/portfolio-combined.html#L6285-L6288) [Portfolio HTML](../../prototypes/portfolio-combined.html#L6315-L6388) [Search and dice test](../../tests/unit/search-and-dice.test.mjs)

ProjectDice picks a random project that differs from the previous pick when more than one exists, and rolls a face from one to six; both take an injectable random source for tests. [Portfolio HTML](../../prototypes/portfolio-combined.html#L6424-L6432)

## Roadmap

The Roadmap module owns the topic list, the career paths and progress. `createProgress(prefs, topics)` keeps its own copy of the saved ticks (so they still count when storage is blocked), merges what another tab saved before every write, and reports `{done, count, total, percent}` where `total` is the length of the topic list, never a hard-coded number. Saved ids that no longer exist are ignored in the count but kept on disk. [Portfolio HTML](../../prototypes/portfolio-combined.html#L6941-L6961) [Roadmap test](../../tests/unit/roadmap.test.mjs#L14-L86)

## Navigation: route coordinator and overlay stack

`createRouteCoordinator` answers which page is showing and what follows a change. `navigate(id, opts, then)` rejects unknown ids, notifies subscribers in subscription order with `(id, prev, opts)`, and runs the optional follow-up after a two-frame `settle`; when the page is already showing, the follow-up runs at once and subscribers are not told again. The main script subscribes one small effect each for showing the page, scrolling, Roadmap animations, navigation chrome and progress strips, and a last one that dispatches a `vk-route` event for the widget scripts. [Portfolio HTML](../../prototypes/portfolio-combined.html#L6435-L6467) [Portfolio HTML](../../prototypes/portfolio-combined.html#L7646-L7698) [Coordinator test](../../tests/unit/coordinator.test.mjs)

`createOverlayStack` keeps the open modals as a stack of `{id, opener, onClose}`: opening the first locks background scrolling through `onLockChange`, closing the last unlocks it, `close` returns the opener so focus can be restored, and `closeTop` lets Escape dismiss the topmost overlay. [Portfolio HTML](../../prototypes/portfolio-combined.html#L6469-L6499)

## Games and the grid solver

`createBlocksGame` and `createPongGame` are pure state machines (no DOM, injectable random source and event callback) that report sound events by name; the canvas drawing and input stay in the page scripts. `solveCheckerboard` takes measured card rectangles, clusters their left and top coordinates, and alternates an edge treatment by the parity of the column plus row slot, so a wrapped grid alternates correctly at any column count. [Portfolio HTML](../../prototypes/portfolio-combined.html#L6244-L6260) [Portfolio HTML](../../prototypes/portfolio-combined.html#L6501-L6600) [Games test](../../tests/unit/games.test.mjs)

## Sound Board and the synth seam

The Sound Board decides when a sound may play; the engine is a swappable synth with `{ready, unlock, play}`. A sound plays only if the board is on, a synth exists and is ready, the page is not hidden, the name is in the fixed vocabulary, and the per-name gap has passed (28 ms by default, longer for the frequent move, wall, hit and rotate sounds). The browser adapter `createWebAudioSynth` generates 8-bit voices from oscillators and filtered noise, with no audio files, and creates its `AudioContext` only on the first user gesture. `createRecordingSynth` is the test double. `sound-ui` wires the board to a floating button and a gesture hook, and a host can put its own synth on `window.VKSynth` before it runs. The on/off choice is saved through the Preference Store. [Portfolio HTML](../../prototypes/portfolio-combined.html#L6963-L7000) [Portfolio HTML](../../prototypes/portfolio-combined.html#L3840-L3878) [Portfolio HTML](../../prototypes/portfolio-combined.html#L7049-L7062) [Sound test](../../tests/unit/sound.test.mjs)

## How tests reach these modules

`loadInlineScript(id)` in `tests/unit/_loader.mjs` reads the HTML file, extracts `<script id="...">`, and evaluates it as a function with a fake `module`, which is why each script exports itself under Node. The tests therefore exercise exactly what ships. See [Testing and release](../operations/testing-and-release.md). [Unit loader](../../tests/unit/_loader.mjs#L1-L14)

## Extending

Put new page-independent behaviour in `vk-core` as a factory that takes its dependencies (storage, a synth, a random source) and add a `*.test.mjs` beside the others; keep DOM wiring in the main script. Anything that persists goes through the Preference Store; anything that changes theme or glass goes through Appearance. See [Editing the portfolio](../workflows/editing-the-portfolio.md).
