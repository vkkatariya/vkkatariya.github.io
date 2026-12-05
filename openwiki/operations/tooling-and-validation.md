---
type: operational guide
title: Tooling and validation
description: Package scripts, HTMLHint rules, and Playwright setup for checking portfolio prototypes. Provides a repeatable local validation loop before changes are shared.
tags: [tooling, validation, testing, playwright]
verified:
  - by: openwiki/0.9.0
    at: 2026-11-12T14:54:45.447Z
sources:
  - id: openwiki-source-d9651273518dfd4e2d81b79c
    resource: repo://.htmlhintrc
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-ebee4a6bd315dc1dfbba354d
    resource: repo://playwright.config.js
  - id: openwiki-source-e978ab0beec3618366334a13
    resource: repo://tests/e2e/index.spec.js
  - id: openwiki-source-48df1d8af4bab90dba94154b
    resource: repo://tests/e2e/phone-and-legacy.spec.js
  - id: openwiki-source-0b6553414d9ee6f2753ec057
    resource: repo://tests/e2e/spa.spec.js
generated: { by: "openwiki/0.9.0", at: "2026-11-12T14:54:45.447Z" }
---

# Tooling and validation

The repository is a static HTML portfolio with no compilation step. Its package scripts provide the routine checks: `npm run build` is intentionally a no-op, `npm run lint:html` runs HTMLHint, and both `npm test` and `npm run test:e2e` invoke Playwright. The test aliases currently execute the same suite.

## HTML linting

`lint:html` checks `prototypes/*.html`, `prototypes/resume/*.html`, and the root `index.html` with `.htmlhintrc`. The config enables checks for doctype, tag and attribute casing, duplicate IDs, title presence, and tag pairing; it permits selected conventions such as inline styles and scripts and has explicit rule overrides. Treat lint output as actionable for the configured file set, not as coverage of every HTML file in the repository.

## Browser tests

`playwright.config.js` discovers tests under `tests`, runs them in a Chromium project, and configures a local `http-server` web server rooted at the repository. The server is started on port 4173 and Playwright waits for its root URL before running tests; reuse of an already-running server is enabled for local development. Browser execution is headless by default, with trace capture on retry. See the actual test files under `tests/e2e/` for assertions and covered user flows.

## Local validation loop

After editing a prototype, run `npm run lint:html` to catch structural issues, then `npm run test:e2e` (or `npm test`) to exercise browser behavior. Use `npm run build` only as a consistency check: it does not compile or validate assets. If browser tests fail, inspect the Playwright output and trace artifacts, confirm the local server can serve the changed file, and rerun after addressing the failure. Review the changed page in a browser as an additional visual check; automated checks do not establish visual correctness.

For the broader change and release process, see [Testing and release](testing-and-release.md); for the workflow specific to portfolio edits, see [Editing the portfolio](../workflows/editing-the-portfolio.md).

## Evidence sources

- `package.json` defines the available scripts and development dependencies.
- `.htmlhintrc` defines lint rules and exceptions.
- `playwright.config.js` defines discovery, browser, server, and trace behavior.
- `tests/` contains the browser tests.
