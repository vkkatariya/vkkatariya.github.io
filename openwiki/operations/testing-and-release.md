---
type: operations guide
title: Testing and release
description: Describes the HTML lint and Playwright browser-test scope, CI triggers, and the configured Vercel and GitHub Pages deployment workflow. Clarifies what passing checks do and do not validate.
tags: [testing, release, ci, deployment]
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
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
  - id: openwiki-source-e978ab0beec3618366334a13
    resource: repo://tests/e2e/index.spec.js
  - id: openwiki-source-48df1d8af4bab90dba94154b
    resource: repo://tests/e2e/phone-and-legacy.spec.js
  - id: openwiki-source-0b6553414d9ee6f2753ec057
    resource: repo://tests/e2e/spa.spec.js
  - id: openwiki-source-55831e92f29f8b3e9d43f58b
    resource: repo://vercel.json
generated: { by: "openwiki/0.9.0", at: "2026-11-12T14:54:45.447Z" }
---

# Testing and release

This is a hand-built static HTML application: there is no compilation or bundling phase, so authored files are the deployable source. Validation combines HTMLHint and browser-level Playwright checks rather than framework unit tests. See [Deployment Model](../architecture/deployment-model.md) for hosting boundaries and [Tooling and Validation](./tooling-and-validation.md) for development tooling.

## Local validation

Run `npm ci` to install the pinned development dependencies. `npm run lint:html` checks `prototypes/*.html`, `prototypes/resume/*.html`, and `index.html` with HTMLHint and `.htmlhintrc`; it does not execute JavaScript or cover every repository file. `npm test` and `npm run test:e2e` both run `npx playwright test`. `npm run build` is only a placeholder that reports no build step is required; it does not compile or validate a release artifact.

Playwright runs one Chromium project from `tests/e2e`, with a 30-second test timeout and base URL `http://localhost:3000`. Its web server starts `http-server` bound to `127.0.0.1:3000` with caching disabled. It reuses an existing server locally, but not in CI. The config uses `/opt/pw-browsers/chromium` when that executable exists, otherwise the normal Playwright browser install. CI runs one retry and GitHub reporting; local runs have no retry and use the list reporter. Tracing is enabled on the first retry. Install Chromium as needed with `npx playwright install chromium` locally.

## Browser-test scope

The specs cover distinct, user-observable paths:

- `spa.spec.js` checks the portfolio SPA's navigation and interactions, persistent interface state, responsive/accessibility expectations, and page content.
- `index.spec.js` checks the intro page and redirect behavior, including forwarding section hashes and the stay-on-intro option.
- `phone-and-legacy.spec.js` checks narrow-screen behavior and legacy URL compatibility.

These are focused browser integration tests of the locally served site, not exhaustive certification. A green run establishes only the encoded scenarios under the configured Chromium project; it does not establish behavior in every engine/device or validate remote host routing, CDN behavior, or infrastructure access controls.

## CI and deploy workflow

`.github/workflows/ci.yml` runs on pushes to `main` and `dev`, and pull requests targeting `main`. It uses Node 20 on Ubuntu 24.04, installs dependencies with `npm ci`, runs HTML lint, then runs Playwright after installing Chromium with dependencies. The E2E job depends on lint passing; on failure it uploads the Playwright report for seven days. CI validates the checked-out commit but is not itself confirmation that a remote deployment completed.

The documented branch practice is feature/fix/docs work through pull requests into `dev`, followed by a release pull request into `main`; `main` is the deployment branch. Vercel's `vercel.json` specifies no framework, serves the repository root as output, enables clean URLs, and contains redirects for legacy resume and portfolio paths. README documents automatic Vercel deployment on pushes to `main`; the configuration describes hosting behavior, not a separate build pipeline. Verify changed clean URLs and redirects on the deployed host when route changes matter.

GitHub Pages is a separate mirror workflow, not an equivalent consequence of the Playwright run. `.github/workflows/pages.yml` triggers on `main` changes to selected public-site paths or by manual dispatch. It runs HTML lint, then uploads and deploys the repository root (adding `.nojekyll`); a post-deploy smoke job checks the root response/server identity and representative SPA content. Its checks are not the same as the local browser suite.

```mermaid
flowchart TD
  change["Change on feature or fix branch"] --> pr["Pull request into dev"]
  pr --> ci["CI HTML lint"]
  ci --> e2e["CI Playwright Chromium tests"]
  e2e -->|pass| release["Release pull request into main"]
  e2e -->|fail| fix["Fix and rerun checks"]
  fix --> pr
  release --> vercel["Vercel deployment on main push"]
  release --> pages["Pages workflow for selected paths or manual run"]
  vercel --> verify["Check host-specific routes"]
  pages --> smoke["Post-deploy Pages smoke checks"]
```

The flow summarizes the documented branch convention and the separately configured host workflows; passing CI alone does not assert successful remote deployment.
