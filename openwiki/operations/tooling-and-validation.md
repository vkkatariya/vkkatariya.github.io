---
type: operations
title: Tooling and validation
description: The npm scripts, HTMLHint, the Playwright dev server and config, which command proves which kind of change, the agent-assist files and the OpenWiki workflow for this no-build static site.
tags: [tooling, npm-scripts, htmlhint, playwright, http-server, openwiki, devlog]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-19T18:36:07.811Z
sources:
  - id: openwiki-source-d124003587fd2c0646da962d
    resource: repo://.claude/hooks/session-start.sh
  - id: openwiki-source-1fe463fcf07912e5cdbb5a91
    resource: repo://.claude/settings.json
  - id: openwiki-source-6d4b4e707b8d60b6ccfa3425
    resource: repo://.github/workflows/openwiki-update.yml
  - id: openwiki-source-ea70eb6c045047448e446296
    resource: repo://.gitignore
  - id: openwiki-source-d9651273518dfd4e2d81b79c
    resource: repo://.htmlhintrc
  - id: openwiki-source-1de6c256af13f424a3e95cbb
    resource: repo://.vercelignore
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-ebee4a6bd315dc1dfbba354d
    resource: repo://playwright.config.js
  - id: openwiki-source-83673859e540101063acd6eb
    resource: repo://tests/e2e/css-budget.spec.js
  - id: openwiki-source-b46bc7405033cc37d3dcb36b
    resource: repo://tests/e2e/dead-surface.spec.js
  - id: openwiki-source-9fd312964d7d2d4a59e013f8
    resource: repo://tests/e2e/font-preload.spec.js
  - id: openwiki-source-e978ab0beec3618366334a13
    resource: repo://tests/e2e/index.spec.js
  - id: openwiki-source-80d6d699484169983177c202
    resource: repo://tests/e2e/route-attribute.spec.js
  - id: openwiki-source-0b6553414d9ee6f2753ec057
    resource: repo://tests/e2e/spa.spec.js
  - id: openwiki-source-e00fc6cf76beab13a8eeb186
    resource: repo://tests/e2e/support.js
  - id: openwiki-source-b3f11f7e818953f422d7bab5
    resource: repo://tests/unit/_loader.mjs
generated: { by: "claude-code", at: "2026-12-19T18:36:07.811Z" }
---

# Tooling and validation

**Mental model:** there is nothing to build, so tooling is a ladder of checks, cheapest first: lint the markup, unit-test the pure modules, then drive the real page in Chromium. Pick the rung that matches the change.

The repository is a static HTML site with no compilation step, so tooling is limited to scripts that check it, a development server, and agent-assist files.

## Which command proves what

| Command | Proves | Use it when |
|---|---|---|
| `npm run lint:html` | the markup is well formed: lowercase tags, double-quoted attributes, doctype first, paired tags, non-empty `src`, a title, unique ids | any HTML edit; seconds |
| `npm run test:unit` | the pure modules (preferences, appearance, roadmap, navigation, search and dice, games, grid alternation, sound) behave, with no browser | logic changes; they load the shipped scripts straight out of `index.html` |
| `npm test` (or `test:e2e`) | the real page works in Chromium, and the four guard specs hold the CSS, route and preload budgets | any visible or structural change; starts its own server |
| `npm run build` | nothing; it echoes that no build step is needed | never as evidence |

A first end-to-end run on a machine needs `npx playwright install chromium`; in the cloud sandbox a bundled Chromium is picked up automatically. The end-to-end suite asserts behaviour and colours, not pixels, so use a screenshot comparison against a baseline when changing layout or the glass look. See [Testing and release](testing-and-release.md) and [Editing the portfolio](../workflows/editing-the-portfolio.md).

## npm scripts and dependencies

The scripts are a no-op `build`, `lint:html`, `test:unit` and the `test` and `test:e2e` aliases that both run Playwright. Dev dependencies are `@playwright/test` pinned to 1.56.1, `htmlhint` and `http-server`; the package is private and has no runtime dependencies. CI uses Node 20, the OpenWiki workflow Node 22. [package.json](../../package.json#L6-L12) [package.json](../../package.json#L16-L20)

## HTML linting

`.htmlhintrc` enables seven rules, and linting covers only the paths named in the package script (`index.html` and `prototypes/resume/*.html`). It checks markup structure, not runtime behaviour: the inline JavaScript is covered by the unit and end-to-end tests. [.htmlhintrc](../../.htmlhintrc#L1-L9) [package.json](../../package.json#L11-L11)

## Serving and browser tests

For local use, serve the root with `npx http-server . -p 8080 -c-1` and open `http://localhost:8080/`; any static server works. Serve over HTTP rather than opening the file, because the app links assets by relative path and the resume pages by absolute `/assets/...`, which resolve only from the site root. [README](../../README.md#L14-L26)

The Playwright configuration discovers tests under `tests/e2e`, runs one Chromium project, starts its own `http-server` on `127.0.0.1:3000`, reuses an existing server only outside CI, and records traces on the first retry. There are ten spec files plus a shared `support.js`. [Playwright config](../../playwright.config.js#L7-L31) [Support](../../tests/e2e/support.js#L1-L61)

```mermaid
flowchart LR
    Edit["edit index.html"] --> Lint["lint:html"]
    Lint --> Unit["test:unit"]
    Unit --> E2E["npm test"]
    E2E --> Shot["screenshot check for visual changes"]
    Shot --> Log["DEVLOG entry, then PR"]
```

## Agent-assist files

- **`AGENTS.md`, `CLAUDE.md`:** working agreements for coding agents (startup reading, task models, the DEVLOG entry, git workflow, and the hard rules that commits and pull requests carry no AI attribution and branch names follow `feat/*`, `fix/*` and so on).
- **`CONTEXT.md`, `GLOSSARY.md`:** stack, decisions, constraints and domain terms.
- **`tasks/`:** `todo.md` (sprint items), `DEVLOG.md` (newest entry at the top, mandatory) and `lessons.md` (prevention rules). A CI check enforces the DEVLOG entry on pull requests.
- **`.agents/`, `.claude/skills/`, `skills-lock.json`:** a third-party skill collection that is local tooling, git-ignored and restored by the skills CLI; `.vercelignore` still lists the paths so a local copy never ships.
- **`.claude/settings.json`, `.claude/hooks/session-start.sh`:** a SessionStart hook that runs `npm install` only in remote Claude Code environments.

[AGENTS](../../AGENTS.md#L1-L10) [.gitignore](../../.gitignore#L69-L72) [.vercelignore](../../.vercelignore#L21-L22) [Session hook](../../.claude/hooks/session-start.sh#L1-L14) [Hook settings](../../.claude/settings.json#L1-L14)

## OpenWiki

`openwiki/` is a generated evidence index of the repository for agents; do not hand-edit it. It is refreshed by running OpenWiki through a coding agent's MCP integration or the CLI, or by the manual-dispatch `openwiki-update.yml` workflow, which installs a pinned `openwiki` version and opens a pull request that touches only the wiki and agent-file blocks. The daily schedule is off until CI credentials exist. [Workflow](../../.github/workflows/openwiki-update.yml#L1-L32) [Workflow](../../.github/workflows/openwiki-update.yml#L56-L70)

## Related pages

- [Testing and release](testing-and-release.md)
- [Editing the portfolio](../workflows/editing-the-portfolio.md)
