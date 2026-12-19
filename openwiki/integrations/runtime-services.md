---
type: Reference
title: Runtime services and external dependencies
description: What the page loads or calls at runtime (two same-origin Vercel scripts, self-hosted fonts, inline icons, synthesised sound), what breaks if each is blocked, how the CSP lines up, and which services only touch the repository.
tags: [runtime, dependencies, analytics, fonts, csp, github-actions, secrets]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-19T18:36:07.811Z
sources:
  - id: openwiki-source-6d4b4e707b8d60b6ccfa3425
    resource: repo://.github/workflows/openwiki-update.yml
  - id: openwiki-source-44cb37dc060120cc46fb9c8e
    resource: repo://assets/fonts/fonts.css
  - id: openwiki-source-39c3295efc089133e87a9c80
    resource: repo://CONTEXT.md
  - id: openwiki-source-f8d10828394c4129061d5b0e
    resource: repo://index.html
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
  - id: openwiki-source-55831e92f29f8b3e9d43f58b
    resource: repo://vercel.json
generated: { by: "claude-code", at: "2026-12-19T18:36:07.811Z" }
---

# Runtime services and external dependencies

**Mental model:** the site is a closed box. It makes no network requests of its own, so the runtime "service list" is short: two deferred same-origin scripts on Vercel and the files that ship with the page. Everything else on this page acts on the repository, not on visitors.

## Runtime profile

The public site is static: no server-side runtime, API routes or build step. The page scripts have no `fetch`, `XMLHttpRequest`, WebSocket or beacon call (the word "WebSocket" appears only in project descriptions), and the CSP's `connect-src 'self'` would block one. Search, theme, glass, sound, the roadmap and every game run in the browser, and visitor state stays in `localStorage`. [README](../../README.md#L8-L10) [index.html](../../index.html#L131-L131) [vercel.json](../../vercel.json#L91-L94)

## What the browser loads

| Dependency | Loaded by | Effect if blocked |
|---|---|---|
| Vercel Speed Insights (`/_vercel/speed-insights/script.js`) | deferred script in the head, after a tiny queue stub | measurement only |
| Vercel Web Analytics (`/_vercel/insights/script.js`) | deferred script in the head, after a queue stub | measurement only |
| Seven self-hosted `woff2` fonts in `assets/fonts/` | inline `@font-face` block in `index.html` (the resume pages use `fonts.css`) | text uses a size-matched local fallback face until the font arrives |
| Icons | inline SVG sprite | nothing to block |
| Sound | synthesised in the browser (Web Audio) | nothing to block |

Both scripts are served from the same origin and exist on Vercel deploys, not on the GitHub Pages mirror, so the CSP needs no extra host. The fonts are latin `woff2` files, so no Google Fonts request is made and the CSP names no font host. `index.html` preloads the five faces the first screen draws with, and Syne and the Cormorant initials only above 560 px, because phones hide the identity widget that uses them. [README](../../README.md#L48-L49) [index.html](../../index.html#L149-L155) [index.html](../../index.html#L179-L185) [index.html](../../index.html#L186-L200) [fonts.css](../../assets/fonts/fonts.css#L1-L13)

```mermaid
flowchart TD
  Visitor["Visitor browser"] --> App["Static portfolio HTML"]
  Vercel["Vercel"] -->|"serves files"| Visitor
  Pages["GitHub Pages mirror"] -->|"serves files"| Visitor
  App -->|"two deferred scripts, Vercel only, same origin"| Analytics["Vercel analytics"]
  App -->|"preferences and progress"| Storage["Browser storage"]
  App -->|"user-clicked links"| Links["GitHub and resource sites"]
```

## Outbound links are navigation, not APIs

GitHub repositories, learning resources and project pages are plain anchors opened in a new tab with `rel="noopener noreferrer"`; the page calls none of their APIs. The home activity grid is decorative and is not backed by a data feed. Standalone project apps run on their own private hosts and are described, not embedded. The in-app Me card only says the private site is reachable from the tailnet and does not link to it. [index.html](../../index.html#L3840-L3840) [index.html](../../index.html#L5903-L5919)

## Configuration and secrets

`vercel.json` configures Vercel as a static host (repository-root output, clean URLs, redirects, response headers, cache rules) and carries no application secrets or API credentials. The app has no environment-variable contract. Local environment files (`.env`, `.env.local`) are git-ignored and listed in `.vercelignore`, so they never ship; treat any such file as sensitive and do not document its contents. [vercel.json](../../vercel.json#L1-L5) [vercel.json](../../vercel.json#L87-L145)

Private `/me` content is excluded from public deployments, and access control is enforced at the network layer on a Tailscale-connected home server, not by client-side checks. See [Hosting and network gating](hosting-and-network-gating.md). [CONTEXT](../../CONTEXT.md#L55-L68) [README](../../README.md#L108-L113)

## Build-time and release-time services

These act on the repository, not on visitors:

- **GitHub Actions:** `ci.yml` (lint, unit and end-to-end jobs), `devlog.yml` (requires a DEVLOG entry on pull requests), `pages.yml` (mirror deploy and smoke test) and `openwiki-update.yml`. See [Testing and release](../operations/testing-and-release.md).
- **OpenWiki update workflow:** manual dispatch only, because the provider login has no unattended equivalent and no CI credentials are configured. When it runs it installs a pinned `openwiki` version and opens a pull request that touches only the wiki and its agent-file blocks. [Workflow](../../.github/workflows/openwiki-update.yml#L1-L7) [Workflow](../../.github/workflows/openwiki-update.yml#L30-L32)
- **Vercel:** builds nothing (`framework: null`), publishes files and posts a preview deployment comment on pull requests.

There is no integration test suite for remote services, because the site has none; the checks are HTML lint, `node:test` unit tests and Playwright end-to-end tests. [README](../../README.md#L86-L98) [package.json](../../package.json#L6-L12)

## Related pages

- [Hosting and network gating](hosting-and-network-gating.md)
- [Performance model](../operations/performance-model.md)
- [Testing and release](../operations/testing-and-release.md)
