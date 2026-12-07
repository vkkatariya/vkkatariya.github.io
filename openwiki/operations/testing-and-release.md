---
type: operations
title: Testing and release
description: What the checks cover (HTML lint, node:test unit tests, Playwright e2e including the dead-surface, route-attribute and css-budget guard specs), how CI is wired, and the feature-branch, dev and main release path.
tags: [testing, playwright, unit tests, ci, release, guard tests]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-07T20:22:03.742Z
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
generated: { by: "claude-code", at: "2026-12-07T20:22:03.742Z" }
---

# Testing and release

## What the checks cover

| Check | Command | Covers |
|---|---|---|
| HTML lint | `npm run lint:html` | HTMLHint over `index.html` and `prototypes/resume/*.html` with `.htmlhintrc` (lowercase tags, double-quoted attributes, doctype first, paired tags, non-empty `src`, a title, unique ids); markup rules only, not runtime behaviour |
| Unit | `npm run test:unit` | `node --test tests/unit/*.test.mjs` (about 50 tests): Preference Store, Appearance, Roadmap, navigation and overlays, search and dice, Blocks and Pong, grid alternation, the Sound Board; no browser |
| End to end | `npm test` (also `test:e2e`) | Playwright specs under `tests/e2e/` (about 220 tests) |

`npm run build` is a placeholder echo: nothing is compiled or bundled, so a green run proves the shipped file loads and behaves, not that a build succeeded. [package.json](../../package.json#L6-L12) [.htmlhintrc](../../.htmlhintrc#L1-L9)

## Unit tests

The tests load the pure modules straight out of `index.html` through `loadInlineScript(id)`, which extracts `<script id="...">` and evaluates it with a fake `module`; they therefore test exactly what ships and need no build. Each spec builds its collaborators in memory (a Map-backed storage, a recording synth, a fake root element) and tests through the module's interface. See [Core modules](../architecture/core-modules.md). [Unit loader](../../tests/unit/_loader.mjs#L1-L14)

## End-to-end tests

`playwright.config.js` runs a single Chromium project against a local `http-server` on `127.0.0.1:3000` with caching disabled (`-c-1`), uses `http://localhost:3000` as base URL, a 30-second timeout for tests and for the server start, one retry and the GitHub reporter in CI (none and the list reporter locally), traces only on the first retry, and reuses an already running server only outside CI. If `/opt/pw-browsers/chromium` exists it is used through `launchOptions.executablePath` with `--no-sandbox`; Playwright ignores a top-level `executablePath`, which is why the option sits under `launchOptions`. [Playwright config](../../playwright.config.js#L1-L31)

Nine spec files hold the browser-level scenarios on one Chromium project: `spa.spec.js` (navigation and history, search, modals, roadmap, theme, layout at several widths, colour contrast, security headers and deploy exclusions), `index.spec.js` (opening the site on Home at `/`, the redirects to it, and the self-hosted fonts at runtime), `phone-and-legacy.spec.js`, one spec each for the glass widget, the playful home widgets and the logo look, and three guard specs described below. `tests/e2e/support.js` is the shared set-up so a spec states only what it checks: `SPA` (`/`), `blockStorage` (makes `localStorage` throw before the page's scripts), `presetTheme`, `goToPage` (calls `showPage` and waits for the page to be active), `settled` (waits until the shown page is visible and no finite animation is still running, with a three-second cap, instead of fixed sleeps) and `resolveColour`. [Support module](../../tests/e2e/support.js#L1-L61) [Index spec](../../tests/e2e/index.spec.js#L1-L117) [SPA spec](../../tests/e2e/spa.spec.js#L995-L997)

Three specs read the source files and guard against drift, so a change that adds dead weight fails CI: `dead-surface.spec.js` (every tracked file directly in `assets/` is referenced; every class or id in a CSS selector exists in the markup or script, with a short list of names built at run time; a page-scoped rule only names classes that page can have), `route-attribute.spec.js` (`data-page` on the root follows every route change, starts as `home` in the markup, survives Back, Forward and reload, and no rule matches the active page with `:has(#pg-...)`), and `css-budget.spec.js` (a ceiling on `!important` outside reduced-motion blocks and on blur declarations, no `html:root:root`, no rule that sets a property an inline style already sets without `!important`, no comment naming an `!important` that is gone). [Dead-surface spec](../../tests/e2e/dead-surface.spec.js#L18-L57) [Route-attribute spec](../../tests/e2e/route-attribute.spec.js#L11-L67) [CSS budget spec](../../tests/e2e/css-budget.spec.js#L22-L59)

The suite is browser-level scenario coverage on one browser; it is not a cross-browser matrix, and it does not prove the private `/me` gate, which lives on the home server. [Playwright config](../../playwright.config.js#L19-L24) [Hybrid deployment model](../architecture/deployment-model.md)

## CI

`.github/workflows/ci.yml` runs on pushes to `main` and `dev` and on pull requests to `main` and `dev`, with read-only token permissions and Node 20 on `ubuntu-24.04` (pinned because `ubuntu-latest` moved to a release Playwright 1.56 cannot install Chromium on). Three jobs: HTML Lint, Unit Tests, and E2E (which `needs` the lint job, installs Chromium and uploads the Playwright report on failure). `.github/workflows/devlog.yml` fails a pull request that does not change `tasks/DEVLOG.md`, except the OpenWiki bot branch. `pages.yml` repeats lint and unit tests before deploying the mirror, then smoke-tests the live page. [CI workflow](../../.github/workflows/ci.yml#L1-L56) [DEVLOG check](../../.github/workflows/devlog.yml#L1-L28) [Pages workflow](../../.github/workflows/pages.yml#L21-L67)

## Release path

1. Branch from `dev` as `feat/*`, `fix/*`, `docs/*`, `chore/*`, `perf/*`, `style/*` or `refactor/*` (never a name that identifies a tool); commits read `<type>(<scope>): <description>` with no AI attribution.
2. Run lint, unit and end-to-end checks, add a DEVLOG entry at the top of `tasks/DEVLOG.md`, and open a pull request into `dev`.
3. Release by a pull request from `dev` into `main`; `main` is protected against force pushes and deletion.
4. Vercel deploys `main` automatically; `pages.yml` deploys the GitHub Pages mirror on the same push when `index.html`, `assets/**` or `prototypes/**` changed.

Vercel preview deployments appear as a comment on each pull request. After a release, check the live site and the Pages smoke test. See [Editing the portfolio](../workflows/editing-the-portfolio.md) and [Tooling and validation](tooling-and-validation.md). [README](../../README.md#L136-L143) [CLAUDE](../../CLAUDE.md#L128-L161) [Pages workflow](../../.github/workflows/pages.yml#L1-L10)
