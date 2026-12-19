---
type: guide
title: Quickstart and navigation
description: One-screen orientation to the single-file portfolio served at /, how to run and validate it, a map of the site and the docs, and which wiki page answers which kind of task; SvelteKit is a planned rewrite, not the current runtime.
tags: [quickstart, repository, architecture, deployment, testing, navigation]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-19T18:36:07.811Z
sources:
  - id: openwiki-source-164e2da859b5277df81c7d94
    resource: repo://.github/workflows/ci.yml
  - id: openwiki-source-5f219f204b3e870beec929d9
    resource: repo://.github/workflows/pages.yml
  - id: openwiki-source-a2371d6362e5db4bc834ad03
    resource: repo://CLAUDE.md
  - id: openwiki-source-f8d10828394c4129061d5b0e
    resource: repo://index.html
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
generated: { by: "claude-code", at: "2026-12-19T18:36:07.811Z" }
---

# Quickstart and navigation

This repository ships a hand-built, single-file portfolio: `index.html`, served at `/`, holds its markup, CSS and client-side behaviour, with no framework and no build step, and the site opens straight on Home with no splash or intro. The page-independent logic is a set of small unit-tested modules loaded from the same file. [README](../README.md#L1-L10) [index.html](../index.html#L1-L3)

```mermaid
mindmap
  root((Portfolio))
    Site
      Home widgets
      Projects
      Roadmap
      About
      Me card
    Code
      index.html
      vk-core modules
      assets and fonts
    Ship
      Vercel main
      Pages mirror
      private /me gate
    Docs
      concepts
      architecture
      integrations
      operations
      workflows
```

## Choose a route into the documentation

| If your task is... | Start here |
|---|---|
| Get the one-page mental picture first | [Mental models](concepts/mental-models.md) |
| Understand the entrypoint, script order and page composition | [Application and runtime](architecture/application-and-runtime.md) |
| Add or change logic (storage, theme, search, roadmap, overlays, sound, games) | [Core modules](architecture/core-modules.md) |
| Find routes, redirects, resume pages or the private `/me` boundary | [Routes and site map](concepts/routes-and-site-map.md) |
| Trace what a visitor can do | [User-facing application](workflows/user-facing-application.md) |
| Change colours, glass, typography or accents | [Visual design system](concepts/design-system.md) |
| Change deployment, headers, caching or network access | [Hybrid deployment model](architecture/deployment-model.md), [Hosting and network gating](integrations/hosting-and-network-gating.md) |
| Know what the page loads from third parties | [Runtime services](integrations/runtime-services.md) |
| Keep the page fast, or read a PageSpeed report | [Performance model](operations/performance-model.md) |
| Run tests, read CI, the guard specs and the release path | [Testing and release](operations/testing-and-release.md), [Tooling and validation](operations/tooling-and-validation.md) |
| Make a safe edit (conventions, branches, DEVLOG) | [Editing the portfolio](workflows/editing-the-portfolio.md) |

For current task context read `AGENTS.md`, `CONTEXT.md`, `GLOSSARY.md`, `tasks/todo.md` and the latest `tasks/DEVLOG.md` entries; they are time-sensitive, so verify status in the source.

## Run and validate

Node 20 or newer. From the repository root:

```bash
npm ci
npx http-server . -p 8080 -c-1     # open http://localhost:8080/
npm run lint:html
npm run test:unit                  # node:test, no browser
npx playwright install chromium    # once
npm test                           # Playwright; starts its own server on 127.0.0.1:3000
```

Serve over HTTP from the repository root rather than opening the file: the app links assets by relative path and the resume pages by absolute `/assets/...`. Any static server works. CI runs lint, unit and end-to-end checks on pushes to `main` and `dev` and on pull requests into both. [README](../README.md#L12-L26) [CI workflow](../.github/workflows/ci.yml#L1-L56) [package.json](../package.json#L6-L12)

## Operational boundary

The public site is served from Vercel and mirrored on GitHub Pages; the same files go to both because the Pages workflow removes everything `.vercelignore` lists. The in-app `Me` section is an informational card; real `/me` content is gated at the network layer on a home server through Tailscale. Never add page-level passwords, client-side auth or private content to a public host.

Work goes through `feat/*`, `fix/*`, `docs/*` and similar branches into `dev`, then from `dev` into `main` by pull request; `main` deploys. Commits carry no AI attribution and every pull request needs a DEVLOG entry. [Pages](../.github/workflows/pages.yml#L1-L10) [README](../README.md#L99-L113) [README](../README.md#L136-L143) [CLAUDE](../CLAUDE.md#L128-L193)
