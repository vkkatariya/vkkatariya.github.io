---
type: guide
title: Quickstart and navigation
description: Orient coding agents to the current static HTML prototype, safe local validation, and the repository's planned SvelteKit work. Use the linked domain pages to investigate architecture, routes, deployment, design, testing, and editing workflows.
tags: [quickstart, repository, architecture, deployment, testing]
verified:
  - by: openwiki/0.9.0
    at: 2026-11-12T14:54:45.447Z
sources:
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
generated: { by: "openwiki/0.9.0", at: "2026-11-12T14:54:45.447Z" }
---

# Quickstart and navigation

This repository currently ships a hand-built, single-file HTML portfolio SPA: `prototypes/portfolio-combined.html` contains its markup, CSS, and client-side behavior, with no framework compilation or build pipeline. `index.html` is a separate introductory splash that redirects to the portfolio. The standalone resume and older resume variants live under `prototypes/resume/`. The repository README says a SvelteKit rewrite is planned, not started; do not treat it as the current runtime.

## Choose a route into the documentation

| If your task is… | Start here |
|---|---|
| Understand the prototype's entrypoints, page composition, and intended SvelteKit direction | [Application prototype and runtime](architecture/application-and-runtime.md) |
| Find public routes, redirects, standalone pages, or the private `/me` boundary | [Routes and site map](concepts/routes-and-site-map.md) |
| Trace what a visitor experiences across pages | [User-facing application workflow](workflows/user-facing-application.md) |
| Change shared CSS, typography, or visual conventions | [Visual design system](concepts/design-system.md) |
| Change deployment, hosting rules, or network access | [Hybrid deployment model](architecture/deployment-model.md) and [Hosting and network gating](integrations/hosting-and-network-gating.md) |
| Run tests, understand CI/release checks, or diagnose validation | [Testing and release](operations/testing-and-release.md) and [Tooling and validation](operations/tooling-and-validation.md) |
| Make a safe portfolio or resume edit | [Editing the portfolio and resume prototypes](workflows/editing-the-portfolio.md) |

For current task context and contributor conventions, consult `AGENTS.md`, `CONTEXT.md`, `tasks/todo.md`, and (as README directs) recent `tasks/DEVLOG.md` entries. These project notes may be time-sensitive; verify status in the current source rather than assuming a task-list item has shipped.

## Run and validate the current prototype

CI uses Node 20. From the repository root:

```bash
npm ci
npx http-server . -p 8080 -c-1
```

Open `http://localhost:8080/prototypes/portfolio-combined`. Serve the repository rather than opening files directly: the intro forwards to the extensionless portfolio URL, which `http-server` resolves; README notes that Python's basic server does not resolve that URL in the same way. There is no application build step; edits to the HTML prototype are direct edits to the shipped file. The package's `build` script explicitly reports that no build is required.

For the normal local check:

```bash
npm run lint:html
npx playwright install chromium
npm test
```

`lint:html` runs HTMLHint on prototype HTML, resume HTML, and `index.html`. Playwright tests start their configured local server on `127.0.0.1:3000`; consult [Tooling and validation](operations/tooling-and-validation.md) and [Testing and release](operations/testing-and-release.md) for the tested surfaces and CI details.

## Operational boundary

The public portfolio and private material are separate. The SPA's `Me` page is an informational placeholder; actual `/me` content is not part of the public repository deployments and is gated at the network layer on a home server through Tailscale. Never add private content to the public app or substitute page-level/client-side authentication for that network boundary. See [Hybrid deployment model](architecture/deployment-model.md) and [Hosting and network gating](integrations/hosting-and-network-gating.md); the repository does not establish every detail of the external infrastructure.

For changes, follow `AGENTS.md` branch/session conventions and verify affected browser surfaces with focused tests and the checks above. Treat implementation and plans separately: the HTML prototype is implemented; SvelteKit is a planned rewrite, not an available scaffold or deployment target.
