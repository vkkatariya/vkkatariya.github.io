---
type: "Reference"
title: "User-facing application"
openwiki_generated: true
verified:
  - by: openwiki/0.9.0
    at: 2026-12-07T20:22:03.742Z
sources:
  - id: openwiki-source-39c3295efc089133e87a9c80
    resource: repo://CONTEXT.md
  - id: openwiki-source-0a08601775c2c8bc024e5462
    resource: repo://docs/design-dual-deployment.md
  - id: openwiki-source-2708973493eb13b0797ac8af
    resource: repo://homelab-configs/me-tailscale-caddy.conf
  - id: openwiki-source-f8d10828394c4129061d5b0e
    resource: repo://index.html
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
  - id: openwiki-source-faaea58d46c00901c1d3f14e
    resource: repo://tests/unit/roadmap.test.mjs
  - id: openwiki-source-55831e92f29f8b3e9d43f58b
    resource: repo://vercel.json
generated: { by: "claude-code", at: "2026-12-07T20:22:03.742Z" }
---


# User-facing application

## Arriving

`/` is the app. There is no splash, intro or redirect: Home is active in the markup, so the first paint is the dashboard, and a deep link such as `/#projects` lands on that section directly. Old URLs (`/prototypes/portfolio-combined`, the old asset paths) redirect to `/`. The theme is restored before first paint, so a visitor who chose light never sees a dark flash. See [Routes and site map](../concepts/routes-and-site-map.md). [index.html](../../index.html#L1-L2) [index.html](../../index.html#L3711-L3713) [vercel.json](../../vercel.json#L1-L20)

```mermaid
sequenceDiagram
    actor Visitor
    participant Edge as Vercel or Pages
    participant App as index.html
    Visitor->>Edge: open / (or /#projects)
    Edge-->>Visitor: index.html, Home active, data-page=home
    Visitor->>App: nav link, search result or Back
    App-->>Visitor: section switches in place, URL hash follows
```

## The five sections

One page switches five sections in place (`showPage(id)`); the URL hash follows in-site navigation so Back, Forward and reload work. Jumps that scroll to an item (a search result, the dice, "view all") keep the current URL. [index.html](../../index.html#L7761-L7775) [index.html](../../index.html#L6338-L6390) [README](../../README.md#L28-L38)

| Section | What a visitor gets |
|---|---|
| Home | a widget dashboard: flip board and clock, identity, a decorative activity grid, Blocks, Pong, eyes that follow the pointer, a project dice, the "try the glass" control, a career timeline and an index of all projects |
| Projects | eight case studies with architecture diagrams, key numbers and skill bars; links go out to repositories and to separately hosted apps |
| Roadmap | a learning roadmap: 11 topics (each opens a dialog), timeline, resources and career paths |
| About | bio, education, skills, languages, interests, contact and a CV download |
| Me | a static card that says the private section is reachable only from the tailnet; it enforces nothing |

## Search

Ctrl/Cmd + K or `/` opens a ranked, typo-tolerant search over pages, projects, roadmap topics, career paths and some page text, with page filters, highlighted matches and snippets, and the last five searches as suggestions. Arrow keys move through results, Enter opens one (navigating to the page and then scrolling to the item once it has settled), and Escape closes the dialog and returns focus. The private Me page is never indexed. See [Core modules](../architecture/core-modules.md). [index.html](../../index.html#L7776-L7830) [index.html](../../index.html#L7896-L7945) [index.html](../../index.html#L5970-L5972)

## Roadmap progress

Each topic opens an accessible dialog managed by the overlay manager (focus trapped, background scroll locked, focus returned to the opener on close, inert while closed). A checkbox ticks a topic as done; the count, percent and the "x / 11" totals update from the topic list, and the saved ticks survive a reload. If browser storage is blocked, ticks still count for the visit. [index.html](../../index.html#L7359-L7369) [index.html](../../index.html#L7267-L7283) [index.html](../../index.html#L5627-L5628) [Roadmap test](../../tests/unit/roadmap.test.mjs#L35-L63)

## Theme and glass

The theme toggle switches dark and light and remembers the choice. The "try the glass" widget turns the glass look off, changes its strength (light, medium, strong) or the backdrop (glow, shapes, plain); it shows itself as unavailable where the browser cannot draw glass or the visitor asks for reduced transparency. All of it goes through Appearance and is saved. See [Visual design system](../concepts/design-system.md). [index.html](../../index.html#L7970-L7975) [index.html](../../index.html#L82-L147)

## Sound and the playful widgets

Sound is off until the visitor presses the floating sound button (shown on Home only, and hidden while the search dialog is open); the choice is remembered. Sounds are 8-bit voices synthesised in the browser, silent while the page is hidden, and throttled. The Home widgets (flip board, Blocks, Pong, eyes, project dice) are playable by pointer, touch or keyboard (Enter plays or pauses, arrows move). Games pause when the page or tab is hidden, when the visitor leaves Home, when the widget scrolls out of view, or when another game starts. Blocks keeps a best score in storage, and the dice opens a random project. [index.html](../../index.html#L7021-L7060) [index.html](../../index.html#L7701-L7708) [index.html](../../index.html#L7976-L8113) [index.html](../../index.html#L3574-L3574) [Games test](../../tests/unit/games.test.mjs)

## Remembered state and its limits

Theme, glass choice, sound, roadmap ticks, recent searches and the Blocks best score are stored in the browser (`localStorage`) and nowhere else; clearing or blocking storage resets them without breaking the site, and nothing is an account or a server session. The fonts are self-hosted, so there are no third-party requests beyond, on Vercel, same-origin analytics scripts. See [Runtime services](../integrations/runtime-services.md). [index.html](../../index.html#L9-L80) [index.html](../../index.html#L148-L155)

## Accessibility and responsiveness

The page is checked from 320 px to 1920 px in both themes, with visible focus rings, `prefers-reduced-motion` and `prefers-reduced-transparency` respected, dialogs inert while closed and focus-trapped while open, and game canvases exposed with labels and keyboard controls. [README](../../README.md#L48-L49) [index.html](../../index.html#L3769-L3769) [index.html](../../index.html#L3795-L3795)

## Running it locally

Serve the repository root with `npx http-server . -p 8080 -c-1` and open `http://localhost:8080/`; any static server works, but `file://` does not, because the app links its assets by relative path and the resume pages by absolute `/assets/...`. See [Editing the portfolio](editing-the-portfolio.md) and [Routes and site map](../concepts/routes-and-site-map.md). [README](../../README.md#L12-L26)

## The private `/me` boundary

Private material is served from the home server behind a Tailscale-only gate and never published on Vercel or GitHub Pages. See [Hybrid deployment model](../architecture/deployment-model.md). [CONTEXT](../../CONTEXT.md#L55-L68)
