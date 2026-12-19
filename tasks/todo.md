# tasks/todo.md — portfolio-website
> Current sprint items. Vishal/Hermes/openclaw manages this file.
> Agents: read at session start. Mark items complete as you go.

---

## Status legend
- `[ ]` — queued
- `[~]` — in progress
- `[x]` — done
- `[!]` — blocked

---

## Phase 0 — HTML Prototypes (in progress)

### 3D Husky Assistant replacing Flip Board (2026-12-19)
Branch `feat/husky-assistant` off `dev` (`55aa3cd`); apply pre-built husky assistant pack (`tasks/husky-assistant/apply.py`) and push branch without opening a PR yet (per owner).

- [x] 1. Preflight checks, build `dist/husky.min.js` (`ba3d8801`), and run `tasks/husky-assistant/apply.py`
- [x] 2. Update `README.md` and `GLOSSARY.md` (replace flip board references with Assistant; leave `openwiki/` for its separate refresh)
- [x] 3. Run `npm run lint:html`, `npm run test:unit`, and full `npx playwright test --workers=2` suite (`247/247` pass)
- [x] 4. Audit diff/constraints, write `tasks/DEVLOG.md` entry, commit cleanly (no handover/pack files, no AI attribution), and push `feat/husky-assistant` (no PR)
- [x] 5. Apply husky chat window redesign (`tasks/husky-chat-redesign/apply.py`: 360px husky side panel, 5-outfit radiogroup switcher persisted in `vk-outfit`, quick topics, joined topbar controls, inline Send pill, 5 thumbnails in `assets/husky/`), verify `lint:html`, `test:unit`, full Playwright E2E (`256/256`), and visual check at `1440x900` & `390x844`

**Results:** `assets/husky.min.js` (`641.2 KB`, sha1 `ba3d8801`) and 5 outfit thumbnails (`assets/husky/outfit-*.webp`) integrated on `feat/husky-assistant`; chat window redesigned with husky side panel, 5-outfit switcher (`vk-outfit`), quick topics, joined sound/close pill, and inline Send pill; `npm run lint:html` (0 errors), `npm run test:unit` (48/48), `npx playwright test --workers=2` (256/256 pass), visually verified at `1440x900` and `390x844` (`?hk=soft`). Pushed to `origin/feat/husky-assistant` with no PR opened per owner instruction.

### Architecture pass 4 (2026-12-19)
Branch `refactor/architecture-pass-4` off `dev` (`7f4f3f2`); all 5 deepening candidates (clean, minimal, fast, production-grade).

- [x] 1. Deepen hot-path `Playable Widget`, `Checkerboard Grid`, and scroll chrome (cached canvas tokens, diffed Pong/Blocks writes, in-place Eyes circles + rAF rect cache, active-page phased `balanceBars`, Roadmap-gated single rAF scroll chrome)
- [x] 2. Consolidate all 120 inline `.ico` and JS icon strings into `currentColor` `<symbol>` sprite entries (`37` → `115` symbols); delete `TOPIC_ICONS`/`CAREER_ICONS`, 46 lines of RGBA attribute-selector CSS, and 12 `!important`s
- [x] 3. Collapse stacked CSS override eras: fold `#lg-css` into base `<style>`, delete dead `[data-theme]`, 18 `.tl-badge.*` (6 `:has()`), and superseded Home rules; ratchet `css-budget.spec.js` `!important` ceiling from `44` to `<=7` (actual `6`)
- [x] 4. Prune orphan `Overlay` options (`blocksLowerShortcuts`/`restoreFocus`/`VKOverlay`), move `createRecordingSynth` to unit tests, switch career search to `data-career-id`, enforce `.pi-tags` parity in unit tests (deleting boot DOM patching), and unify 5 post-core scripts into formatted `<script id="vk-app">` (`9` → `3` `window.VK*` globals)
- [x] 5. Harden `.vercelignore` (`/node_modules`, `/prototypes/node_modules`, `/.vercel`), add HSTS + COOP headers in `vercel.json`, and add 3 Playwright runtime-efficiency guards (Pong, Eyes, Home scroll)
- [x] 6. Verified via 16-view pixel diff, parallel Standards/Spec/Security reviews, `lint:html`, `test:unit` (48/48), and Playwright E2E (229/229)

**Results:** `index.html` trimmed by `28.3 KB` (`502,876 B` → `474,611 B`), `!important` outside reduced-motion reduced `44` → `6`, `<style>` `3` → `2`, `<script>` `12` → `8`, `window.VK*` globals `9` → `3`; all lint, unit, E2E, and PR CI checks green.

### Design simplification (friend's feedback, 2026-12-08) — planned, not started
Feedback: the bento grid and live widgets are the strength; "too much at once" is the weakness (mixed card styles, many fonts, skill percentages, long project breakdowns). Measured 2026-12-08 at 1440px: Home 2.8k px high with 1 card style; Projects 15k px with 4 card styles and no images; 6 font families; ~38 self-rated skill bars. Keep the Home bento grid and live widgets as they are.

- [ ] 1. Remove the skill scores (do first): replace the ~38 `.skill-bar` rows in the Projects case studies with plain stack tags; delete the `.skill-bar*` CSS and inline `width:NN%`. Keep the Roadmap career percentages (a different feature). Test first: no `.skill-bar` or score in `#pg-projects`; `dead-surface.spec.js` and `css-budget.spec.js` stay green
- [ ] 2. Fonts 6 to 3: Space Grotesk (headings), Outfit (body), one mono. Merge JetBrains Mono into DM Mono (or the reverse; compare), drop Syne and Cormorant (the name and the V/K initials). Saves ~49KB of the 133KB of fonts and two preloads; update `assets/fonts/`, `fonts.css` usage, the preload list and `font-preload.spec.js`. Compare before/after with the 30-view screenshot harness in both themes before keeping it (the name and logo look changes)
- [ ] 3. Project details in pop-ups: the 8 case studies (~79KB of markup, 15k px of scroll) become detail pop-ups opened from the project index cards, reusing `createOverlayManager`. Blocked on the owner supplying redacted or demo screenshots (the projects run on private hosts; Finance Buddy shows financial data); no invented images
- [ ] 4. One card style (last, mock one page first): Home already has one (20px, blur, thin border); Projects (4 styles) and About (3) mix 14px/20px/flat/10px and the odd/even 4px colour bar from #40/#41 (`balanceBars()`). Decide whether to keep the bar system before changing it
- Order: 1, then 2 (one branch, screenshots in the PR), then 3 once screenshots exist, then 4

### Architecture pass 3 (2026-12-07)
Branch `refactor/architecture-pass-3` off `dev` (`9ce052a`, merged `origin/dev` `479be47` after PR #71 removed the intro); all 5 architecture deepening candidates.

- [x] 1. Deepen `Overlay` (`createOverlayManager` in `#vk-core`): unify `#modal-overlay` and `#sxOv` behind one adapter seam (symmetric Tab wrap, attached-opener focus restoration, `inert`, shortcut gating, single global keydown handler)
- [x] 2. Deepen `Navigation` (`createNavigation` in `#vk-core`): absorb initial/unknown hash resolution, `syncHash`, scroll-target top-scroll suppression, single subscriber seam (drop `vk-route` CustomEvent and leaked `showPage`)
- [x] 3. Deepen `Catalog` & `Search`: sync drifted `01 / 04`..`04 / 04` & project tags in `index.html` with `Catalog.PROJECTS`; collapse 13 `SearchEngine` helpers into `createSearchSession` (grouping, `LIMIT` caps, recents, cursor wrap)
- [x] 4. Deepen `Playable Widget` runtime & `ProjectDice`: `createProjectDice` state machine, `createBlocksDragTracker`, and `createWidgetHost` enforcing page/tab hide pauses across all 6 timed Home widgets (`Flip Board`, `Blocks`, `Pong`, `Eyes`, `Dice`, `Live Clock`)
- [x] 5. Deepen `Appearance` & `Preference Store`: replace `watchGlass` with unified `subscribe` seam (theme + glass, deleting `MutationObserver` + 60ms delay); align storage ownership after intro removal
- [x] 6. Replace shallow unit tests with interface-level Node tests, update E2E tests cleanly, sharpen `GLOSSARY.md`, run `lint:html`, `test:unit`, and Playwright suite

**Results:** Merged `origin/dev` (`479be47`, PR #71 font diet + intro removal) cleanly into `refactor/architecture-pass-3`; removed intro-specific bridges/flags from `index.html`, `GLOSSARY.md`, and unit tests while keeping all 5 deepenings intact. Verified `npm run lint:html`, `npm run test:unit`, and `npx playwright test --workers=1`.

### Architecture pass 2 (2026-12-06) — PR #65, merged
Branch `refactor/architecture-pass-2`; source: `improve-codebase-architecture` report, candidates 1 to 6.

- [x] Dead logo-look code deleted (`lg` class dropped); one source for pill glide factors; activity-cell colour set at creation
- [x] Roadmap module in vk-core: topics, careers, progress; total derived; one paint path
- [x] Navigation: `navigate(id, opts, then)`, `subscribe`, `VKCore.settle`; onRoute split into subscribers
- [x] Appearance: one writer of theme and glass onto the root
- [x] Sound board: policy in vk-core, WebAudio adapter, no test hooks in production
- [x] Shared e2e support module; settle-based waits after navigation
- [x] README rewritten, GLOSSARY refreshed, `openwiki/` regenerated through the OpenWiki MCP integration (12 pages, stale claims reconciled)
- [x] Remaining `!important`s in lg-css trimmed with the pixel harness (89 to 61 raw, 44 outside reduced-motion; `css-budget.spec.js` keeps it there); dead CSS and five unused assets removed; the active page is one `data-page` attribute on `<html>`, not 26 `:has(#pg-…)` selectors (`refactor/leaner-surface`)
- [ ] Optional: move the topic modal and Site Search UI out of the main script

**Results:** lint clean, 50 unit tests, seeded screenshot diff identical across 38 views, each candidate its own commit. Review fixes: `settled()` no longer waits a flat 3 s, roadmap progress with blocked storage, `toggleTheme` without `this`, CI on PRs into `dev`, `.vercelignore` covers gitignored private paths, lg-js scroll-fallback test. Left as is: `window.VKSynth` override and `createRecordingSynth` (tests need them), `pages.yml` permissions scoping and the `devlog.yml` comment (pre-existing).

### Pre-release review fixes: `dev` -> `main` (2026-12-06) — released in #66
- [x] Security review of the release delta: no findings at >=80% confidence
- [x] Nav links keep the URL on the visible page (Back / Forward / reload)
- [x] Five `resume-v*` redirects restored in `vercel.json`
- [x] CI: `unit` job, `pages.yml` runs unit tests, DEVLOG check skips the OpenWiki bot branch
- [x] Pong `dt` clamp, `esc()` escapes `'`, `launchOptions` in the Playwright config, deploy exclusions (`new-logos`, dotfiles, private paths)
- [x] OpenWiki workflow is manual dispatch only (`chore/ci-hygiene`); restore the cron once CI credentials exist
- [ ] Owner action: `main` branch protection should require HTML Lint, Unit Tests, E2E Tests
- [ ] Optional: hash-based CSP, Dependabot, pin Actions by SHA, reformat dense inline scripts
- [x] `dev` released to `main` in #66 (carried #36, #37, #40, #41, #46 and everything since)
- [x] Real-phone scroll test of the glass tiles (owner confirmed done 2026-12-07)

### Subtle logo look + game sounds (2026-12-06) — merged (#61)
Source: `tasks/handover-logo-subtle.md` (local, untracked); branch `feat/logo-subtle`.

- [x] V/K in steel blue and champagne at subtle strength, scroll-gliding glass pills, 8-bit game sounds behind an off-by-default button, full-width Contact and hidden Identity on phones
- [x] Architecture fixes merged in and the logo, sound and contact code conformed to them; flipboard click sound added
- [x] Verified: lint, 192 Playwright tests, visual QA at 1440/800/390/360 in both themes, sound on/off/reload, reduced motion

### Deepen SPA architecture (2026-12-06) — merged (#62)
Branch `fix/codebase-architecture-improvment`; all six deepening candidates, keeping the single file and zero dependencies.

- [x] PreferenceStore module (theme, glass, Blocks best, roadmap progress, recent searches, sound) with unit tests
- [x] GridAlternation solver unifying the accent-bar alternation on Home, Projects, Roadmap and About
- [x] Catalog, SearchEngine and ProjectDice as pure modules (no DOM scraping)
- [x] Navigation coordinator: declarative `data-nav` / `data-scroll`, one overlay stack, post-transition scroll, `window.showPage` / `openModal` aliases
- [x] BlocksGame and PongGame state machines behind a shared canvas host
- [x] CSS override stack collapsed; dead `.clock-*`, `.skill-row`, `.si-*` rules and inline career colours removed; light-mode dot fills fixed

**Results:** lint clean, 15 unit tests, Playwright 180/180. `prototypes/resume/*.html` stay standalone.

### Playful home widgets (2026-12-05) — merged (#60)
Flip board (`#home-clock`), Blocks (`#pz-tet`), Pong (`#pz-pong-w`), Eyes (`#pz-eyes`) and Project dice (`#pz-dice`) replace System Time, Skills, Stack, Projects count and Hermes OAuth.

- [x] Five tiles swapped, CSS and JS added, specs updated; 180 tests and lint green
- [x] QA at 1440, 800 and 390px in both themes (widgets and glass toggle); PR to `dev`

### "Try the glass" widget (2026-12-05) — merged (#59)
Source: `tasks/handover-glass-widget.md` (local, untracked); branch `feat/glass-widget`. One 2x1 homepage widget (`#home-glass`) replaces the "now" and "homelab" tiles and sets `data-gl`, `data-gls`, `data-glb` on `<html>` (defaults on / light / glow), saved as `vk-glass`.

- [x] T1: failing tests first (`glass-widget.spec.js`), then markup (two tiles replaced, head restore script, CSS after the glass block, controls script), light-mode icon check (L-061), lint and `npm test`
- [x] T2: phone rows, fallback CSS and contrast fixes (labels first, then shape alpha), pixel-measured readability tests at 5 widths in both themes, screenshots, docs, PR #59 merged

Risks: removing 2 s11 tiles changes the home grid flow (check rows at all widths); odd/even bar rule must still work (widget gets no special bar); real-phone scroll test with `strong` needs a device.

### Glassmorphism surfaces (2026-12-04) — merged (#56)
Source: `tasks/handover-glass.md` (local only); branch `feat/glassmorphism`. Soft glow behind and light-strength glass on the outer surfaces; not liquid glass; no layout, type or palette changes.

- [x] `#gl-bg` as a direct child of `<body>`, outside every `.page` (L-015)
- [x] One glass recipe replacing the stacked rules (body glow, Home widget zone, `.pcard`, `.pill`, hover shadows); `--glass-*` tokens kept (many uses)
- [x] Kept: coloured left bars with the odd/even rule, Roadmap `#timeline` and `#careers` hues; `/me` untouched
- [x] Readability: `--w60` lifted in both themes, `.ph-label` in light; the three named light-theme contrast misses fixed
- [x] Docs (CLAUDE.md design layers, CONTEXT.md) and specs updated; new tests: outer cards blur on all four pages, `#gl-bg` outside every `.page`
- [x] 7. Perf: blurred elements counted (Home 15, Projects 79, Roadmap 65, About 17, see Results); the real-phone scroll test is done (owner, 2026-12-07)
- [x] Verified: lint, tests, screenshots desktop / tablet / 390px in both themes against the preview; DEVLOG and PR

Not covered by the mockup, to check: tablet widths, scrolled content, search palette, modals, progress widget. `/me`: ask before changing.

**Results:** 117/117 plus 6 new or updated pass, lint clean. Blurred elements: Home 15, Projects 79, Roadmap 65, About 17. Real-phone scroll test not done (needs a device). Two older contrast misses remain (roadmap "learning path overview", about "Education").

### One accent colour per page (2026-12-04)
Graphite plus one accent per page: Home `--sand`, Projects `--lime`, About `--orange`; Roadmap unchanged; nav links in page colours, Roadmap link grey `#888780`.

- [x] Scoped `--c-*` token remap on `:root` so it follows the theme; hardcoded colours converted (timeline, badges, contribution grid, homelab LEDs, finance bars, top glow, `--nothing-red`)
- [x] Tests: two rewritten, new two-tone test in both themes plus a nav test; README colour paragraph
- [ ] Not checked: focus ring / search palette / pop-ups outside the pages, SVG icons with hardcoded `rgba()` strokes

### Visual polish / interaction pass
- [x] Pop-out hover on all widgets and blocks; the topbar liquid-glass effect applied to every widget; top-right nav pill fully rounded
- [x] Roadmap header matches Projects and About; timeline fonts bigger
- [x] Font stack: DM Mono readability fixed; NDOT accent font rolled out (Branches 1-7), then removed entirely (2026-06-27) after deploy feedback and reverted to Space Grotesk

### Design System Migration — Final Fixes (2026-10-25) ✅ COMPLETE
- [x] Type: `.ph-title` and hero sizes restored, `.pi-title` 19px and `.cs-title` display 700 in Space Grotesk, case studies free-floating
- [x] Hue system: distinct topbar icon hues; every home widget coloured (neutral `--bg2` with a 3px curved top accent bar, hue label and icon); project and free widgets lose the outline for a 4px hue left border with spring hover
- [x] Roadmap: radial mind map under the timeline plus 11 core topics (phase cards, modal tree), pop-ups use the `.w:hover` spring, internal nav with SVG icons that no longer overlaps the brand and tools pills, timeline bar lifts without scaling
- [x] Search: collapsed to an icon by default (floating glass button at 560px and below); working site search on Ctrl/⌘+K and `/` (client-side index, filters, typo tolerance); focus ring softened to 35% accent
- [x] Topbar breathing room (home gap 8px to 28px, 32px on phones); home all-projects icons hued per project; `/me` bare logo (5KB webp); About description loses its card wrapper; availability text removed
- [x] `index.html` moved onto the design system (tokens, fonts, 0.85s intro once per tab session, reduced motion, section-hash forwarding); merged `fix/*` branches deleted
- [x] Test suite 73 tests (spa, phone-and-legacy, index specs), all green, lint covers `index.html`; 40/40 visual audit passed and deployed

### Accent bar rebalance (2026-10-31) — merged (PR #40), released in #66
The hue accent bar was overused: Home widgets moved it from the top edge to a 4px left border, and Projects (95 bars before) went to an odd/even pattern (43 after): items 1, 3, 5 keep the bar, items 2, 4, 6 get a transparent left border of the same width; the two wide panels (`.vis-wrap`, `.cs-skills`) lose it; the pattern flips per row in the two-column cases so it does not stripe columns. The hover ring still shows the hue on every card.

- [x] Home widgets: top bar to left bar (CSS, hover, padding)
- [x] Projects: odd/even bars on `.pi`, `.cs-stat`, `.feat`, `.pipe-stage`, `.plat`; none on `.vis-wrap`, `.cs-skills`
- [x] Playwright assertions updated and added; `npm test` 74/74, lint clean, screenshots in both themes at 1280/390, no horizontal shift on the 12 home widgets
- [x] Merged PR #40 to `dev` (7263c84) after an independent review (no blocking defects)
- [ ] Follow-up (cosmetic): between about 460px and 600px the 3 `.plat` cards wrap to 2 columns (`auto-fit, minmax(170px, 1fr)`), so plain odd/even puts the bar on cards 1 and 3 in the same column. Fix by moving Projects onto `balanceBars()` (also unifies the two approaches)

### Accent bar rebalance, part 2: Roadmap + About (2026-10-31) — merged (PR #41), released in #66
Same treatment for Roadmap (14 top bars to the left; 26 left bars alternate) and About (8 left bars). The grids are `auto-fit` and the topic filter hides cards, so CSS-only `:nth-child` would stripe columns; a small `balanceBars()` reads the real layout and tags every other visible card `data-nobar` (re-runs on resize, filter click, modal open; without JS every card keeps its bar).

- [x] Roadmap `.phase-card` / `.career-card` top bar to left bar; `balanceBars()` and `[data-nobar]` CSS for Roadmap and About
- [x] +11 Playwright tests (no neighbouring cards share a bar state at 1280/860/390, after each filter, after a desktop-to-phone resize); `npm test` 85/85 on the merged result, lint clean
- [x] Independent review of #41: two small issues fixed (the `ResizeObserver` now watches the JS-rendered grids; groups with no visible card are skipped); merged to `dev` after merging `origin/dev` into the branch
- [x] Released to `main` in #66

### Roadmap mobile nav + card surfaces (2026-10-31) — merged and released in #66
From a phone screenshot of the dev preview: the roadmap nav sat at the bottom on phones and several widgets were near-black.

- [x] Phone (559px and below): roadmap nav is an icons-only pill in the topbar row; 560-1000px keeps the bottom pill; the search FAB and progress widget are back in their normal positions
- [x] `.guide-col`, `.topic-card`, `.resource-item`, `.int-card`, `.skill-group` and `.mcard` moved from `--bg3` to `--bg2`, hover `--bg3`
- [x] Roadmap title starts at 120px on phones like Projects and About; dead space before "Learning path overview" removed
- [x] Playwright: nav in the topbar row at 320/360/390/430/559, bottom pill at 560-1000, card backgrounds equal the other widgets'; `npm test` 99/99, lint clean, no overlap at 320
- [ ] Review follow-ups (PR #46): unify the Projects `:nth-child` bar CSS with `balanceBars()`; replace the one-pixel `@media (min-width:560px) and (max-width:560px)` FAB lift by unifying the 559/560 breakpoints; move the Hermes/Contact inline `padding-left` into CSS; check FAB focus return on iOS Safari
- [ ] Open: at 560px and above the roadmap title still starts at 196px (Projects 120px, About 120-130px): same 76px double padding on tablet and desktop. Decide whether to align those too

### Performance — cut the root-load cost (scoped 2026-10-26; Phases 1 and 2 built 2026-12-07 in PR #69, live since release PR #70)
**Goal:** root URL adds ~0ms over direct portfolio; first paint ~350-400ms (was ~560ms). **Baseline (ARM board, median of 7):** direct app 559ms, root `/` 634ms (+75ms), apex (308 + root) 789ms (+230ms).

**Decisions:** (1) splash removed entirely (owner decision 2026-12-07): the site opens straight on Home, no splash page, redirect or intro; (2) self-hosted fonts approved; (3) canonical host: apex `vishal-katariya.com` (owner decision 2026-12-07); (4) HTML staleness: 60s + stale-while-revalidate 1h (owner decision 2026-12-07).

- [x] **Phase 1 — remove hops, cache assets**
  - [x] `/` serves the app as a physical move (`index.html`, `assets/`), not a rewrite, because the Pages mirror cannot rewrite; old `/prototypes/portfolio-combined`, `.html` and `/prototypes/assets/*` redirect permanently
  - [x] Splash page and intro removed (it briefly existed as an in-app overlay before the owner dropped it); canonical, og:url and e2e tests updated
  - [x] One canonical host: the apex `vishal-katariya.com` is the primary domain in Vercel (owner confirmed 2026-12-07); `www` 308s to it and the page's canonical, og:url and og:image already name it
  - [x] Cache headers: fonts `immutable` for a year, `/assets/:file` one day + stale-while-revalidate, the document `max-age=60, stale-while-revalidate=3600` (decision 4)
  - [x] Logos: 3KB and 5KB WebPs replace 28KB and 81KB PNGs; no internal `.html` links left
- [~] **Phase 2 — fonts off critical path**
  - [x] Self-hosted latin woff2 for all six families, inlined `@font-face` (`font-display: swap`), four faces preloaded, Google preconnects and CSP hosts removed
  - [x] Fonts trimmed with `fonttools` (PR `perf/font-diet`): 204KB to 133KB in 7 files, preloaded four 124KB to 72KB (Cormorant 39KB to 3.7KB capitals only, Syne 35KB to 13.7KB static 800, DM Mono 300 dropped); the ~80KB target is not reachable without cutting glyphs from the variable fonts, which saved under 1KB per family when the weight axis was limited
  - [x] Size-adjusted fallback faces (Arial / Courier New with `size-adjust` and ascent/descent overrides) for Outfit, Space Grotesk, Syne, JetBrains Mono and DM Mono, in every font stack
  - [x] Preloads follow the viewport (`perf/flip-and-font-preloads`): Syne and the Cormorant initials only above 560px (phones hide that widget), DM Mono 400/500 and JetBrains Mono preloaded everywhere; mobile LCP (simulated) 2927 to 2777ms, `font-preload.spec.js` keeps the list equal to what the first screen loads
  - [x] Flip board restarts a cell with the Web Animations API instead of a class toggle around a forced layout: 232 to 22 layouts in the first 4s on desktop, 236 to 34 on a phone
  - [x] PSI 2026-12-08 on the released site: mobile 98 (was 96), desktop 100; Speed Index 1.9s, LCP 2.3s, TBT 0, CLS 0. Remaining mobile LCP was the Home clock: rewriting its three text nodes every second made the first rewrite (about 1s in) a late LCP candidate; it now writes only what changed (`perf/clock-writes`; local mobile 96 to 100 over 5 runs, simulated LCP 2777 to 1727ms). Forced reflow was `window.innerWidth` in the activity-grid code at load (not the flip board); it uses `matchMedia` now
  - [ ] Left over, not worth doing (measured 2026-12-08): the first route replays the page fade at DOMContentLoaded (no metric effect); a Home-only document: dropping the other pages' markup and CSS saves ~21KB compressed and moves FCP/Speed Index by ~26ms with LCP unchanged (the earlier ~45KiB estimate counted uncompressed bytes); minifying the inline CSS would save ~14KB compressed but needs a build step; the non-composited `<i>` in PSI is the flip board's clip-path (Lighthouse labels it "width"; the old CSS keyframes showed the same). Optional, owner decisions: logo cache lifetime (unversioned names), HSTS `includeSubDomains`/`preload`, a COOP header, `aria-label`s on the four identical "GITHUB" links
- [ ] **Phase 3 — optional** (only if Phases 1–2 insufficient)
  - [x] ~~Lazy-load non-home DOM as fragments~~ measured, no-go: with `#pg-projects`, `#pg-roadmap`, `#pg-about` removed at load the main thread saves 7 to 35 ms (9% at 390px, 23% at 1440px), and `<template>` content is downloaded and parsed anyway; revisit only if a real phone shows load cost
  - [ ] Service worker for near-instant repeat visits
- Not worth doing (measured): removing glass/shadows/animations, `content-visibility`, trimming JS, more preconnects

**Re-measure:** Playwright 7 runs median; FCP via `timeOrigin + paint['first-contentful-paint']`; main-thread via Performance.getMetrics.

**Verified 2026-12-07** (cloud sandbox, not the ARM board; gzipped `http-server`, emulated 4G with 60ms latency and 3MB/s, 390px, median of 7; Google Fonts were unreachable there, so the old version's font cost is understated): old (`main`) vs new (`dev` plus the font diet and no intro): first visit first paint 1532ms to 282ms and Home visible 1677ms to 316ms (-81%); repeat visit 307ms to 298ms and 364ms to 317ms. The gain is the removed splash page, its 0.85s wait, the redirect and the second document. An earlier measurement with the in-app intro overlay still in (1615ms to 1232ms) is superseded.

- [x] Release #70 merged; live check 2026-12-07 on `vishal-katariya.com`: `/` 200 with `max-age=60, stale-while-revalidate=3600` and the CSP without Google hosts, `/prototypes/portfolio-combined` and `/prototypes/assets/og-image.png` 308 to `/` and `/assets/og-image.png`, `www` 308 to the apex, fonts `max-age=31536000, immutable`, deleted assets 404, `/me/` 404 on the public host, Pages mirror serves `data-page="home"`.
- [x] `openwiki/` refreshed for the app served at `/` (merged in 41166de)
- [ ] Refresh the `openwiki/` design-system page after `perf/flip-and-font-preloads` merges (it says four faces are preloaded; now seven, three of them per viewport)

### Follow-ups (open, optional)
- [ ] 860px home grid leaves empty third column
- [ ] Consider raising search focus ring above 35% if keyboard visibility a concern
- [ ] `.srch-label` uses undefined `var(--w40)` — define or use `--w60`

### Core prototype tasks
- [x] Design system defined (NothingOS, Liquid Glass, Neomorphism, NeoPOP); font stack Cormorant Garamond + Space Grotesk + Outfit + DM Mono
- [x] Portfolio v4 homepage (3-pill glass topbar, widget grid), `/projects` (4 case studies with inline visualizations), `/about`, `/roadmap`, then the combined single-file SPA with the shared topbar, all sections and SPA switching; structural bugs fixed, background tokens restored
- [x] Roadmap page finished to match `cs-roadmap.html` (slide-over topbar fixed, invisible topic/career cards rendered)
- [x] Project dev setup (AGENTS.md, CONTEXT.md, README.md, DEVLOG.md, todo.md, lessons.md); CV PDF generated with Playwright
- [x] `/me` gated behind Tailscale on athena at the network layer; public Vercel excludes it

### Roadmap page (#pg-roadmap) — mobile/JS bugfix pass — 2026-06-19
- [x] Fixed the JS crash (modal-overlay and modal-close referenced before the DOM), relocated modal and progress-widget markup to the body level, fixed the progress-widget visibility race
- [x] Fixed the "dark rectangle / ghost pill" (leaked nav rules rescoped to `#roadmap-internal-nav`) and the cascade specificity blocking `top:auto`; `#pg-about` missing `</div>` fixed, unblocking `/me`
- [x] Shared-nav mobile layout via a 3-tier responsive plan (860/560/380px)
- [x] Verified: topics grid (11), careers grid (10), filters, timeline accordion, checkbox to progress widget, modal open/close, desktop/tablet/mobile, clean console

### Polish task #3 follow-up — project skill bars
- [x] Scored skill bars on each of the 8 `.cs-section`s (38 bars, colour bands at 70/50)

### Content + structure cleanup (2026-06-23)
- [x] Content cleaned across all pages (`feat/content-cleanup`); 4 new projects added to `/projects` (Portfolio Website, Hermes OAuth, OpenClaw Dashboard, Unilox Fitness AI) and projects 5-8 artifacts redesigned to match 1-4; only the Hermes OAuth project became a homepage widget (decided)
- [x] Redirecting links fixed; duplicate homepage about and contact widgets removed; homepage content cleanup v2 (DevOps time chip, Darmstadt x6, STACK moved, bigger headings); contact widget keeps Email + GitHub and `open to werkstudent jobs`; projects stat `12 shipped` to `8 shipped`
- [x] About photo swapped for the real one (680×761, `object-fit: cover`); SVG icons added to ~122 widgets at 12-28px
- [x] Topbar centered grouping with the "Not available" status, language toggle synced; 29/29 tests passing

### Theme + color
- [x] Dark/light toggle persisted in localStorage; light mode finished (remaining dark rectangles, buttons and widgets); SVG icon visibility in light mode fixed (`html.light svg.ico` for all 113+ icons)
- [x] Roadmap colour profile extended to home, projects, about and me
- [ ] Contact form with email endpoint (Resend or Nodemailer)
- [x] CV PDF linked from About and the homepage contact; GitHub contribution grid as a manual count (`51`), API approaches abandoned

### Brand assets (2026-06-30 → updated 2026-11-07)
- [x] Favicon from the glass VK logo across browsers and devices (PR #8)
- [x] Logo rolled out in six places: left brand pill scroll-swap, right profile icon, OG banner (1200×630), homepage `#home-identity` mark, intro mark, `/me` auth card (PRs #9, #33)

### Logo Redesign Rollout (2026-11-07) — merged in #49 (`tasks/kickoff-redesign-logo-update.md`)
Branch `feat/redesign-logo-update`; source: the `new-logos/` set (`logo.png` primary plus blue, brown and mono variants, 5016×5016 with a ~330px black margin).

- [x] Source master tight-cropped to the squircle (1024×1024, L-068) and every derivative regenerated: site marks (`logo-128.png`, `logo-192.webp`, `logo-256.png`, `logo-512.png`, `logo-cropped.png`), favicon and PWA suite (`favicon.ico` also at the repo root, SVG, 16/32px PNGs, `apple-touch-icon`, `icon-192/512/mask`), and the 1200×630 Open Graph banner rendered from `_og-template.html`
- [x] Staging directory `new-logos/` (3.9MB) left out of #49, then committed on purpose as sources in #50
- [x] Visual QA via Playwright screenshots (intro, homepage topbar at scroll 0 and 200, `#home-identity`, `#pg-me`, OG image, favicons at 16 and 32px in both themes); `npm test` and `lint:html` green

### Resume redesign ✅ COMPLETE (2026-07-01)
- [x] `prototypes/resume.html` rebuilt on the portfolio design system (light grey and dark themes, glass widgets, SVG icons, 4-font stack): one A4 page with photo, name, status pills, contact pills, skills, languages, interests, education, 5 projects and the Amazon DNW4 experience, print stylesheet, single corner-to-corner wrapper; original preserved; PR #15
- [x] `cv.pdf` regenerated (1-page A4, 974KB) with visual QA at A4, screen and print preview

### New widgets
- [x] Featured Hermes One OAuth Fork widget on the homepage (VIEW to projects, GITHUB to the repo); `/me` auth decided: Tailscale network-layer gate on athena

### Live deployment (2026-06-27)
- [x] GitHub Pages auto-deploys on push to `main` (live at `vkkatariya.github.io`, CNAME removed); Vercel production auto-deploys `vishal-katariya.com` with preview deployments (Deployment Protection off at the time)
- [x] Root redirect splash (meta refresh, JS fallback, "ENTER PORTFOLIO" link; replaced by the in-app intro, then removed entirely 2026-12-07); Speed Insights and Web Analytics on the live HTML files; minimal `vercel.json` and package.json build script
- [x] Subpath rewrites are moot: the app is one document at `/` with `#section` navigation, and old paths redirect through `vercel.json`
- [x] `vishalkatariya.dev` is not used (see `docs/design-dual-deployment.md`); the site lives on the apex `vishal-katariya.com`

---

## Phase 1 — SvelteKit Scaffold

**Stack decisions (2026-06-27):** Svelte 5 (runes), TypeScript strict, `@sveltejs/adapter-static`, TS modules for data, Vercel deploy, parallel cutover via `/v2` subpath, archive old HTML after cutover.

**Architecture:** Public routes on Vercel; private `/me/*` and backend on athena behind Tailscale.

### 1a — Project init
- [ ] `pnpm create svelte@latest web` — Svelte 5 + TS + ESLint + Prettier + Vitest
- [ ] Install `@sveltejs/adapter-static`, configure `svelte.config.js`
- [ ] `tsconfig.json` — strict mode, noImplicitAny, strictNullChecks, noUncheckedIndexedAccess
- [ ] Design tokens: `src/lib/styles/tokens.css` — `--w`, `--w30`, `--w60`, `--green`, `--blue`, `--acc`, `--bg` + light-mode overrides
- [ ] Self-hosted fonts: copy `assets/fonts/` to `static/fonts/` and port the inlined `@font-face` rules and preloads (no Google Fonts, no Ndot)
- [ ] `src/app.css` — global reset, dot-matrix body bg, CSS variables, base typography
- [ ] `src/lib/styles/glass.css` — extract `.glass` and `.liquid-glass` from `index.html`

### 1b — Layout + shared components
- [ ] `src/routes/+layout.svelte` — 3-pill glass topbar (port from `index.html`)
- [ ] `src/lib/components/PillTopbar.svelte` — props: `currentRoute`, `available`; active state via store
- [ ] `src/lib/components/NavLink.svelte` — single nav link with hover/active states
- [ ] `src/lib/components/WidgetGrid.svelte` — CSS grid container
- [ ] `src/lib/components/Widget.svelte` — base glass wrapper (s11/s12/s21/s22 variants)
- [ ] `src/lib/components/Footer.svelte` — copyright + nav + contact
- [ ] `src/lib/components/Icon.svelte` — sprite-based (load icons.svg, accept `name` prop); light-mode compatible
- [ ] `src/lib/stores/theme.ts` — dark/light store (default dark, persist localStorage, mirror to html[data-theme])
- [ ] `src/lib/stores/lang.ts` — en/de store, translation function `$t('key')`, mirror to html[lang]
- [ ] `src/lib/stores/route.ts` — current route state, drives topbar active state

### 1c — Data layer
- [ ] `src/lib/data/projects.ts` — 8 projects (id, title, tagline, year, stack, tags, csSections, repoUrl, liveUrl)
- [ ] `src/lib/data/skills.ts` — 6 core skills with proficiency scores
- [ ] `src/lib/data/timeline.ts` — career timeline entries
- [ ] `src/lib/data/edu.ts` — education entries (h_da CS, languages, certifications)
- [ ] `src/lib/data/topics.ts` — roadmap topics (from TOPICS const)
- [ ] `src/lib/data/now.ts` — current "now" widget content
- [ ] `src/lib/data/about.ts` — bio, intro, contact info
- [ ] Each file exports typed constants with interfaces in `src/lib/types/`

### 1d — Migration order (sequential, lowest risk first)

**1d.1 — `/me` page (simplest)**
- [ ] `src/routes/me/+page.svelte` — port identity vault content
- [ ] `src/routes/me/+page.ts` — load data from `src/lib/data/`
- [ ] Browser-verify at all 5 viewports (320, 400, 560, 860, 1920)
- [ ] Light-mode verify
- [ ] **Gate:** confirm pattern works before migrating more pages

**1d.2 — `/about` page**
- [ ] `src/routes/about/+page.svelte` — bio + edu + skills + languages + interests + contact
- [ ] Wire skills/edu/lang/contact components
- [ ] Browser-verify + light-mode + cross-breakpoint

**1d.3 — `/projects` page**
- [ ] `src/routes/projects/+page.svelte` — project cards + detailed cs-sections
- [ ] `src/lib/components/ProjectCard.svelte` — `.pcard` style
- [ ] `src/lib/components/CsSection.svelte` — case study wrapper
- [ ] `src/lib/components/NodeDiagram.svelte` — projects 5, 8
- [ ] `src/lib/components/Pipeline.svelte` — project 6
- [ ] `src/lib/components/PlatformGrid.svelte` — project 7
- [ ] `src/lib/components/BarChart.svelte` — project 1
- [ ] Browser-verify all 8 project sections

**1d.4 — `/roadmap` page**
- [ ] `src/routes/roadmap/+page.svelte` — timeline + topic cards + career cards
- [ ] `src/lib/components/RoadmapPage.svelte` — self-contained roadmap
- [ ] `src/lib/components/InternalNav.svelte` — in-page nav swap
- [ ] `src/lib/components/TimelineEntry.svelte`
- [ ] `src/lib/components/TopicCard.svelte`
- [ ] Browser-verify topbar morph animation

**1d.5 — `/` homepage (highest risk — last)**
- [ ] `src/routes/+page.svelte` — homepage with WidgetGrid
- [ ] Port all 12+ widgets from current grid
- [ ] Wire dynamic widgets (System Time clock, GitHub contribution grid)
- [ ] Hero section with portrait + intro

### 1e — Pre-cutover verification
- [ ] All 5 routes pass Svelte/TS strict-mode build
- [ ] All 5 routes render identical content to old HTML (visual diff at 1920px)
- [ ] All 5 routes render correctly at 320/400/560/860/1920px (both modes)
- [ ] All routes load with no console errors
- [ ] Lighthouse: Perf >90, A11y >95, Best Practices >95, SEO >95
- [ ] Bundle size <200kb per route (gzipped)
- [ ] Deployed to `/v2` subpath on Vercel, accessible for 1 week parity testing

### 1f — Cutover
- [ ] Day 0: Deploy SvelteKit to `vishal-katariya.com/v2/*`
- [ ] Days 1-7: User reviews daily, reports regressions
- [ ] Day 7: Flip Vercel config to serve SvelteKit from apex
- [ ] Day 7+30: Keep old HTML archived in `archive/`
- [ ] Day 37: Delete old `index.html` from repo

### 1g — Site opening latency
Done: see the Performance section above (splash and redirect removed, cache headers, self-hosted fonts, flip board without forced layouts).

---

## Phase 2 — Public Routes
Covered by Phase 1d (the routes are ported there in order); the old per-page prototype files this list named no longer exist.

---

## Phase 3 — `/me` Private Section
- [ ] Host `/me/*` on athena behind Tailscale (Caddy allowlist or bind to Tailscale IP)
- [x] Gating mechanism: Tailscale network-layer only (no page-level/client-side auth)
- [ ] `/me/vault` — identity vault
- [ ] `/me/docs` — integrate artifacts from notion-artifacts project
- [ ] `/me/notes` — future Notion workspace mirror (backlog)

### Tailscale gate reference
```caddy
me.auxois-wyrm.ts.net {
    @not_tailscale { not remote_ip 100.64.0.0/10 }
    respond @not_tailscale "Access denied — Tailscale required" 403
    reverse_proxy localhost:8900
}
```
Or bind upstream to Tailscale IP: `python3 -m http.server 8900 --bind "$(tailscale ip -4)"`

---

## Phase 4 — Deploy
- [x] Vercel project connected to `vkkatariya/vkkatariya.github.io` (apex `vishal-katariya.com` is canonical; `www` redirects to it)
- [x] GitHub Pages mirror deployed by `pages.yml`, smoke-tested after each deploy
- [ ] Private `/me/*` served from athena via Tailscale MagicDNS (`auxois-wyrm.ts.net`)
- [ ] Smoke test the SvelteKit routes once Phase 1 exists

---

## Backlog (unscheduled)
_(empty — all items moved to Phase 0)_