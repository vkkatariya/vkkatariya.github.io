---
type: operations
title: Testing and release
description: What the checks cover (HTML lint, node:test unit tests, Playwright e2e including the four guard specs that ratchet CSS, dead surface, routes and font preloads), how CI is wired, and the feature-branch, dev and main release path.
tags: [testing, playwright, unit-tests, ci, release, guard-specs]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-19T18:36:07.811Z
sources:
  - id: openwiki-source-164e2da859b5277df81c7d94
    resource: repo://.github/workflows/ci.yml
  - id: openwiki-source-251ae334dd66fa8a8672a077
    resource: repo://.github/workflows/devlog.yml
  - id: openwiki-source-5f219f204b3e870beec929d9
    resource: repo://.github/workflows/pages.yml
  - id: openwiki-source-d9651273518dfd4e2d81b79c
    resource: repo://.htmlhintrc
  - id: openwiki-source-a2371d6362e5db4bc834ad03
    resource: repo://CLAUDE.md
  - id: openwiki-source-39c3295efc089133e87a9c80
    resource: repo://CONTEXT.md
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-ebee4a6bd315dc1dfbba354d
    resource: repo://playwright.config.js
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
  - id: openwiki-source-83673859e540101063acd6eb
    resource: repo://tests/e2e/css-budget.spec.js
  - id: openwiki-source-b46bc7405033cc37d3dcb36b
    resource: repo://tests/e2e/dead-surface.spec.js
  - id: openwiki-source-9fd312964d7d2d4a59e013f8
    resource: repo://tests/e2e/font-preload.spec.js
  - id: openwiki-source-e978ab0beec3618366334a13
    resource: repo://tests/e2e/index.spec.js
  - id: openwiki-source-48df1d8af4bab90dba94154b
    resource: repo://tests/e2e/phone-and-legacy.spec.js
  - id: openwiki-source-80d6d699484169983177c202
    resource: repo://tests/e2e/route-attribute.spec.js
  - id: openwiki-source-0b6553414d9ee6f2753ec057
    resource: repo://tests/e2e/spa.spec.js
  - id: openwiki-source-e00fc6cf76beab13a8eeb186
    resource: repo://tests/e2e/support.js
  - id: openwiki-source-b3f11f7e818953f422d7bab5
    resource: repo://tests/unit/_loader.mjs
  - id: openwiki-source-55831e92f29f8b3e9d43f58b
    resource: repo://vercel.json
generated: { by: "claude-code", at: "2026-12-19T18:36:07.811Z" }
---

# Testing and release

**Mental model:** a ratchet, not a build. Nothing is compiled, so green CI proves the shipped file loads and behaves; the guard specs make sure the file cannot quietly get heavier or messier.

```mermaid
flowchart LR
    Branch["feat/ or fix/ branch off dev"] --> PR["PR into dev"]
    PR --> Lint["HTML Lint"]
    PR --> Unit["Unit Tests"]
    PR --> Dev["DEVLOG check"]
    Lint --> E2E["E2E (Playwright, needs lint)"]
    Unit --> Merge["merge to dev"]
    E2E --> Merge
    Dev --> Merge
    Merge --> Rel["PR dev into main"]
    Rel --> Vercel["Vercel deploys main"]
    Rel --> Pages["pages.yml: lint, unit, deploy, smoke test"]
```

## What the checks cover

| Check | Command | Covers |
|---|---|---|
| HTML lint | `npm run lint:html` | HTMLHint over `index.html` and `prototypes/resume/*.html` with `.htmlhintrc`; markup rules only, not runtime behaviour |
| Unit | `npm run test:unit` | `node --test tests/unit/*.test.mjs`: Preference Store, Appearance, Roadmap, navigation and overlays, search and dice, Blocks and Pong, grid alternation, the Sound Board; no browser |
| End to end | `npm test` (also `test:e2e`) | Playwright specs under `tests/e2e/` on one Chromium project |

Counted on 2026-12-19 with `npx playwright test --list` and a `node --test` run: 231 end-to-end tests in 10 spec files and 48 unit tests in 8 files. `npm run build` is a placeholder echo: nothing is compiled or bundled. [package.json](../../package.json#L6-L12) [.htmlhintrc](../../.htmlhintrc#L1-L9) [README](../../README.md#L8-L10)

## Unit tests

The tests load the shipped inline scripts straight out of `index.html` through `loadInlineScript(id)`, which extracts `<script id="...">` and evaluates it with a fake `module`, so they test exactly what ships and need no build. Each spec builds its collaborators in memory (Map-backed storage, a recording synth, a fake root). [Loader](../../tests/unit/_loader.mjs#L1-L14)

## End-to-end tests

`playwright.config.js` runs one Chromium project against a local `http-server` on `127.0.0.1:3000` with caching disabled, uses `http://localhost:3000` as base URL, allows 30 seconds per test and for the server start, retries once with the GitHub reporter in CI (no retry and the list reporter locally) and records traces on the first retry. It reuses an existing server only outside CI and switches to a local Chromium when `/opt/pw-browsers/chromium` exists. [Playwright config](../../playwright.config.js#L5-L31)

The ten spec files are browser-level scenarios, not a cross-browser matrix: `spa.spec.js` (navigation, search, modals, roadmap, theme, layout at several widths, contrast), `index.spec.js` (opening at `/`, redirects, headers, self-hosted fonts), `phone-and-legacy.spec.js`, `glass-widget.spec.js`, `playful-widgets.spec.js`, `logo-subtle.spec.js`, and the four guard specs below. `support.js` gives them one place to visit the SPA, block storage, preset the theme, go to a page, wait for it to settle (capped at three seconds) and resolve a CSS colour, which replaces fixed sleeps after navigation. [Playwright config](../../playwright.config.js#L19-L24) [Support](../../tests/e2e/support.js#L1-L61) [Index spec](../../tests/e2e/index.spec.js#L1-L10)

## Guard specs

Four specs read the source files and fail on drift, so a change that adds weight or dead code fails CI. The numbers only go down.

| Spec | What it ratchets | Current limit |
|---|---|---|
| `css-budget.spec.js` | `!important` outside reduced-motion blocks; declarations that set a blur; the `html:root:root` specificity patch; no-op rules and stale `!important` comments | at most 7 `!important`; at most 7 blur declarations, and the recipe must read `--gl-blur`; no `html:root:root` |
| `dead-surface.spec.js` | tracked files directly in `assets/`; classes and ids named in CSS; page-scoped rules naming classes their page lacks | every asset referenced; no CSS name matching nothing (six `badge-*` names built at run time are listed); no misplaced page-scoped selector |
| `route-attribute.spec.js` | `data-page` on the root follows every route change; no `:has(#pg-...)` match on the active page; no root or body `:has()` rule | Home in the markup; page rules read the attribute (more than 20); the accent beats the default by specificity |
| `font-preload.spec.js` | the preload list equals the fonts the first screen loads, on a phone and on a desktop | exact equality |

[css-budget](../../tests/e2e/css-budget.spec.js#L22-L59) [dead-surface](../../tests/e2e/dead-surface.spec.js#L18-L57) [route-attribute](../../tests/e2e/route-attribute.spec.js#L11-L95) [font-preload](../../tests/e2e/font-preload.spec.js#L18-L33)

The suite does not prove the private `/me` gate, which lives on the home server. See [Hybrid deployment model](../architecture/deployment-model.md).

## CI

`.github/workflows/ci.yml` runs on pushes to `main` and `dev` and on pull requests to both, with read-only token permissions and Node 20 on `ubuntu-24.04` (pinned because `ubuntu-latest` moved to a release Playwright 1.56 cannot install Chromium on). Three jobs: HTML Lint, Unit Tests, and E2E, which needs the lint job. A separate `devlog.yml` fails a pull request that does not change `tasks/DEVLOG.md` (the scheduled OpenWiki bot branch is exempt), and is kept apart so the branch filters in `ci.yml` cannot skip it. [CI](../../.github/workflows/ci.yml#L1-L59) [DEVLOG check](../../.github/workflows/devlog.yml#L1-L28)

GitHub Pages deploys through lint, unit tests, deploy and a post-deploy smoke test, while Vercel deploys `main` automatically; these host-level checks are distinct from the CI jobs. Vercel is configured for static output from the repository root with clean URLs, redirects, response headers and cache rules. [Pages](../../.github/workflows/pages.yml#L21-L155) [README](../../README.md#L99-L106) [vercel.json](../../vercel.json#L1-L5) [vercel.json](../../vercel.json#L87-L145)

## Release path

1. Branch from `dev` as `feat/*`, `fix/*`, `docs/*`, `chore/*`, `perf/*`, `style/*` or `refactor/*` (never a name that identifies a tool); commits read `<type>(<scope>): <description>` with no AI attribution.
2. Run lint, unit and end-to-end checks, add a DEVLOG entry at the top of `tasks/DEVLOG.md`, and open a pull request into `dev`.
3. Release by a pull request from `dev` into `main`; merging into `main` needs the owner's word.
4. Vercel deploys `main`; `pages.yml` deploys the mirror on the same push when `index.html`, `assets/**` or `prototypes/**` changed.

Vercel preview deployments appear as a comment on each pull request. After a release, check the live site and the Pages smoke test, and re-run PageSpeed three times (see [Performance model](performance-model.md)). The tests do not establish privacy protection for `/me`; that is a network gate. [README](../../README.md#L136-L143) [CLAUDE](../../CLAUDE.md#L128-L161) [CONTEXT](../../CONTEXT.md#L55-L68)

## Related pages

- [Hybrid deployment model](../architecture/deployment-model.md)
- [Tooling and validation](tooling-and-validation.md)
- [Editing the portfolio](../workflows/editing-the-portfolio.md)
