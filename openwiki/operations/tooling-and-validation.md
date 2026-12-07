---
type: operations
title: Tooling and validation
description: The npm scripts, HTMLHint, the Playwright dev server and config, the local validation loop, agent-assist files and the OpenWiki workflow for this no-build static site.
tags: [tooling, npm scripts, htmlhint, playwright, http-server, openwiki, devlog]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-07T20:22:03.742Z
sources:
  - id: openwiki-source-d124003587fd2c0646da962d
    resource: repo://.claude/hooks/session-start.sh
  - id: openwiki-source-1fe463fcf07912e5cdbb5a91
    resource: repo://.claude/settings.json
  - id: openwiki-source-6d4b4e707b8d60b6ccfa3425
    resource: repo://.github/workflows/openwiki-update.yml
  - id: openwiki-source-d9651273518dfd4e2d81b79c
    resource: repo://.htmlhintrc
  - id: openwiki-source-1de6c256af13f424a3e95cbb
    resource: repo://.vercelignore
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-ebee4a6bd315dc1dfbba354d
    resource: repo://playwright.config.js
  - id: openwiki-source-453611660ffbf02a66fa4bf3
    resource: repo://skills-lock.json
  - id: openwiki-source-83673859e540101063acd6eb
    resource: repo://tests/e2e/css-budget.spec.js
  - id: openwiki-source-b46bc7405033cc37d3dcb36b
    resource: repo://tests/e2e/dead-surface.spec.js
  - id: openwiki-source-e978ab0beec3618366334a13
    resource: repo://tests/e2e/index.spec.js
  - id: openwiki-source-80d6d699484169983177c202
    resource: repo://tests/e2e/route-attribute.spec.js
  - id: openwiki-source-0b6553414d9ee6f2753ec057
    resource: repo://tests/e2e/spa.spec.js
  - id: openwiki-source-e00fc6cf76beab13a8eeb186
    resource: repo://tests/e2e/support.js
generated: { by: "claude-code", at: "2026-12-07T20:22:03.742Z" }
---

# Tooling and validation

The repository is a static HTML site with no compilation step, so tooling is limited to scripts that check it, a development server, and agent-assist files.

## npm scripts and dependencies

| Script | Does |
|---|---|
| `build` | echoes that no build step is needed; a placeholder |
| `lint:html` | HTMLHint over `index.html` and `prototypes/resume/*.html`, using `.htmlhintrc` |
| `test:unit` | `node --test tests/unit/*.test.mjs`, no browser |
| `test`, `test:e2e` | Playwright end-to-end suite (both run the same command) |

Dev dependencies are `@playwright/test` pinned to 1.56.1, `htmlhint` and `http-server`; the package is private and has no runtime dependencies. CI uses Node 20, the OpenWiki workflow Node 22. [package.json](../../package.json#L6-L21)

## HTML linting

`.htmlhintrc` enables seven rules: lowercase tag names, double-quoted attribute values, doctype first, paired tags, non-empty `src`, a required title and unique ids. It checks markup structure of the listed files only; it does not run scripts, and the inline JavaScript in the app is covered by the unit and end-to-end tests instead. [.htmlhintrc](../../.htmlhintrc#L1-L9) [package.json](../../package.json#L11-L11)

## Serving and browser tests

For local use, serve the root with `npx http-server . -p 8080 -c-1` and open `http://localhost:8080/`. Any static server works (`python3 -m http.server` too) but serve over HTTP rather than opening the file: the app links its assets by relative path and the resume pages by absolute `/assets/...`, which only resolve from the site root. The Playwright config starts its own `http-server` on `127.0.0.1:3000` with caching disabled, a Chromium project, 30-second timeouts and traces on first retry; see [Testing and release](testing-and-release.md) for the details and the shared `support.js`. [README](../../README.md#L12-L26) [Playwright config](../../playwright.config.js#L7-L31)

## Local validation loop

After editing the app: run `npm run lint:html`, then `npm run test:unit` (fast, no browser), then `npm test`. A first run on a machine needs `npx playwright install chromium`. In the cloud sandbox a bundled Chromium is picked up automatically. Use a screenshot comparison against a baseline when changing layout or the glass look, since the end-to-end suite asserts behaviour and colours, not pixels. See [Editing the portfolio](../workflows/editing-the-portfolio.md). [README](../../README.md#L12-L23) [Playwright config](../../playwright.config.js#L5-L18)

## Agent-assist files

- **`AGENTS.md`, `CLAUDE.md`**: working agreements for coding agents (startup reading, task models, DEVLOG entry, git workflow, and the hard rules that commits and pull requests carry no AI attribution and branch names follow the `feat/*`, `fix/*`, … scheme).
- **`CONTEXT.md`, `GLOSSARY.md`**: stack, decisions, constraints and domain terms.
- **`tasks/`**: `todo.md` (sprint items), `DEVLOG.md` (newest entry at the top, mandatory per session) and `lessons.md` (prevention rules). A CI check enforces the DEVLOG entry on pull requests.
- **`.agents/`, `.claude/skills/` and `skills-lock.json`**: a third-party skill collection that is local tooling, git-ignored and no longer tracked (restored from `skills-lock.json` by the skills CLI); `.vercelignore` still lists the paths so a local copy never ships.
- **`.claude/settings.json` and `.claude/hooks/session-start.sh`**: a SessionStart hook that runs `npm install`, only in remote Claude Code environments.

[AGENTS](../../AGENTS.md#L1-L10) [CLAUDE](../../CLAUDE.md#L128-L161) [.gitignore](../../.gitignore#L69-L72) [Session hook](../../.claude/hooks/session-start.sh#L1-L14) [.vercelignore](../../.vercelignore#L17-L20)

## OpenWiki

`openwiki/` is a generated evidence index of the repository for agents; do not hand-edit it. It is refreshed by running OpenWiki (through a coding agent's MCP integration or the CLI) or by the manual-dispatch `openwiki-update.yml` workflow, which installs a pinned version and opens a pull request touching only the wiki and agent-file blocks. The daily schedule is disabled until CI credentials exist. Generated pages must not name tailnet hostnames or describe private `/me` content. [OpenWiki workflow](../../.github/workflows/openwiki-update.yml#L1-L32) [OpenWiki instructions](../../openwiki/INSTRUCTIONS.md#L26-L30) [DEVLOG check](../../.github/workflows/devlog.yml#L1-L28)
