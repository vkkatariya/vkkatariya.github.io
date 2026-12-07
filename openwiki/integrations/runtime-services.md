---
type: "Reference"
title: "Runtime services and external dependencies"
openwiki_generated: true
verified:
  - by: openwiki/0.9.0
    at: 2026-12-07T20:22:03.742Z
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
generated: { by: "claude-code", at: "2026-12-07T20:22:03.742Z" }
---


# Runtime services and external dependencies

## Runtime profile

The public site is static: no server-side runtime, API routes or build step. The app itself makes no network requests of its own: there is no `fetch`, `XMLHttpRequest`, WebSocket or beacon call in the page scripts, and the CSP's `connect-src 'self'` would block one. Search, theme, glass, sound, the roadmap and every game run entirely in the browser, and visitor state stays in `localStorage`. The word "WebSocket" in the page only appears in project descriptions of other apps. [index.html](../../index.html#L9-L80) [vercel.json](../../vercel.json#L87-L100) [README](../../README.md#L8-L10)

## What the browser loads from third parties

There is one kind of third-party request left, and it is first-party in origin:

| Dependency | Where | Effect if blocked |
|---|---|---|
| Vercel Speed Insights and Web Analytics (`/_vercel/speed-insights/script.js`, `/_vercel/insights/script.js`) | deferred scripts in the head of the app | measurement only; they are served from the same origin and exist on Vercel deploys, not on GitHub Pages |

The fonts are no longer a third-party dependency: they are self-hosted latin `woff2` files in `assets/fonts/`, declared inline in `index.html` and shared with the resume pages through `fonts.css`, so there is no Google Fonts preconnect or stylesheet and the CSP names no font host; if a font fails to load, a size-matched local fallback face covers it. Everything else is self-contained too: icons are inline SVG (no icon CDN), the game sounds are synthesised with WebAudio (no audio files), and images are local assets. [index.html](../../index.html#L148-L155) [index.html](../../index.html#L182-L195) [README](../../README.md#L48-L49) [Fonts README](../../assets/fonts/README.md#L5-L14)

```mermaid
flowchart TD
  Visitor["Visitor browser"] --> App["Static portfolio HTML"]
  App -->|"deferred scripts, Vercel only, same origin"| Analytics["Vercel analytics"]
  App -->|"read and write preferences"| Storage["Browser storage"]
  App -->|"user-clicked links"| Links["GitHub and resource sites"]
  Vercel["Vercel"] -->|"serves files"| Visitor
  Pages["GitHub Pages mirror"] -->|"serves files"| Visitor
```

## Outbound links are navigation, not APIs

GitHub repositories, learning resources and project pages are plain anchors that open in a new tab with `rel="noopener noreferrer"`; the page does not call their APIs. The home activity grid is decorative and is not backed by a data feed. Standalone project apps run on their own private hosts and are described, not embedded. [index.html](../../index.html#L3840-L3841) [index.html](../../index.html#L3884-L3885) [README](../../README.md#L34-L36)

## Configuration and secrets

`vercel.json` configures Vercel as a static host (repository-root output, clean URLs, redirects, response headers) and carries no application secrets or API credentials. The app has no environment-variable contract. Local environment files (`.env`, `.env.local`) are git-ignored and listed in `.vercelignore`, so they never ship; treat any such file as sensitive and do not document its contents. [vercel.json](../../vercel.json#L1-L5) [.gitignore](../../.gitignore#L11-L13) [.vercelignore](../../.vercelignore#L25-L25)

The private `/me` content is deliberately outside the public deploys; the in-app `#pg-me` card only says that the private site is reachable from the tailnet and does not link to it. Access control lives at the network layer on the home server. See [Hosting and network gating](hosting-and-network-gating.md). [index.html](../../index.html#L5947-L5962) [CONTEXT](../../CONTEXT.md#L55-L68)

## Build-time and release-time services

These act on the repository, not on visitors:

- **GitHub Actions**: `ci.yml` (lint, unit and end-to-end jobs), `devlog.yml` (requires a DEVLOG entry on pull requests), `pages.yml` (mirror deploy and smoke test) and `openwiki-update.yml`. See [Testing and release](../operations/testing-and-release.md).
- **OpenWiki update workflow**: manual dispatch only. Its daily schedule was removed because the provider login has no unattended equivalent and no CI credentials are configured; it would otherwise fail every day once on `main`. When it runs it installs a pinned `openwiki` version and opens a pull request that touches only the wiki and its agent-file blocks. [OpenWiki workflow](../../.github/workflows/openwiki-update.yml#L1-L8) [OpenWiki workflow](../../.github/workflows/openwiki-update.yml#L30-L32)
- **Vercel**: builds nothing (`framework: null`), publishes files, and posts a preview deployment comment on pull requests.

There is no test suite for remote services or credential rotation because the site has none to test; repository checks are HTML lint, `node:test` unit tests and Playwright. [package.json](../../package.json#L6-L12)
