---
type: workflow
title: User-facing application
description: What a visitor can do on the site - arrive through the intro splash, move between the five sections, use search, tick roadmap topics, change theme and glass, turn on game sounds and play with the home widgets - and which of those choices are remembered in the browser.
tags: [user-flows, spa, search, roadmap, widgets, accessibility, preferences]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-06T20:47:10.280Z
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
  - id: openwiki-source-c00d0aeb417e6e95db7cab19
    resource: repo://prototypes/portfolio-combined.html
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
  - id: openwiki-source-faaea58d46c00901c1d3f14e
    resource: repo://tests/unit/roadmap.test.mjs
  - id: openwiki-source-55831e92f29f8b3e9d43f58b
    resource: repo://vercel.json
generated: { by: "claude-code", at: "2026-12-06T20:47:10.280Z" }
---

# User-facing application

## Arriving: the intro splash

At `/` a short animated splash plays (about 0.65 s), then redirects to the app with `location.replace`; tapping the logo enters at once. A section hash such as `/#projects` is forwarded, `/#stay` keeps the splash on screen (used for previews and tests), a repeat visit in the same tab skips it, and without JavaScript a `<noscript>` meta refresh takes over. The splash reads the saved theme itself so it matches the app. [index.html](../../index.html#L36-L39) [index.html](../../index.html#L128-L147)

```mermaid
sequenceDiagram
    actor Visitor
    participant Root as index.html
    participant SPA as portfolio-combined
    Visitor->>Root: open /
    alt hash is stay
        Root-->>Visitor: splash stays
    else seen in this tab, or timer ends
        Root->>SPA: location.replace(app URL + allowed hash)
    end
    Visitor->>Root: tap the logo
    Root->>SPA: enter at once
```

## The five sections

One page switches five sections in place (`showPage(id)`); the URL hash follows in-site navigation so Back, Forward and reload work. Jumps that scroll to an item (a search result, the dice, "view all") keep the current URL. [Portfolio HTML](../../prototypes/portfolio-combined.html#L7700-L7727) [README](../../README.md#L28-L38)

| Section | What a visitor gets |
|---|---|
| Home | a widget dashboard: flip board and clock, identity, a decorative activity grid, Blocks, Pong, eyes that follow the pointer, a project dice, the "try the glass" control, a career timeline and an index of all projects |
| Projects | eight case studies with architecture diagrams, key numbers and skill bars; links go out to repositories and to separately hosted apps |
| Roadmap | a learning roadmap: 11 topics (each opens a dialog), timeline, resources and career paths |
| About | bio, education, skills, languages, interests, contact and a CV download |
| Me | a static card that says the private section is reachable only from the tailnet; it enforces nothing |

## Search

Ctrl/Cmd + K or `/` opens a ranked, typo-tolerant search over pages, projects, roadmap topics, career paths and some page text, with page filters, highlighted matches and snippets, and the last five searches as suggestions. Arrow keys move through results, Enter opens one (navigating to the page and then scrolling to the item once it has settled), and Escape closes the dialog and returns focus. The private Me page is never indexed. See [Core modules](../architecture/core-modules.md). [Portfolio HTML](../../prototypes/portfolio-combined.html#L7728-L7742) [Portfolio HTML](../../prototypes/portfolio-combined.html#L7881-L7890)

## Roadmap progress

Each topic opens an accessible dialog (focus trapped, background scroll locked, focus returned to the opener on close). A checkbox ticks a topic as done; the count, percent and the "x / 11" totals update from the topic list, and the saved ticks survive a reload. If browser storage is blocked, ticks still count for the visit. [Portfolio HTML](../../prototypes/portfolio-combined.html#L7238-L7260) [Portfolio HTML](../../prototypes/portfolio-combined.html#L7319-L7330) [Roadmap test](../../tests/unit/roadmap.test.mjs#L35-L63)

## Theme and glass

The theme toggle switches dark and light and remembers the choice. The "try the glass" widget turns the glass look off, changes its strength (light, medium, strong) or the backdrop (glow, shapes, plain); it shows itself as unavailable where the browser cannot draw glass or the visitor asks for reduced transparency. All of it goes through Appearance and is saved. See [Visual design system](../concepts/design-system.md). [Portfolio HTML](../../prototypes/portfolio-combined.html#L7911-L7916) [Portfolio HTML](../../prototypes/portfolio-combined.html#L82-L134)

## Sound and the playful widgets

Sound is off until the visitor presses the floating sound button; the choice is remembered. Sounds are 8-bit voices synthesised in the browser, silent while the page is hidden, and throttled. The Home widgets (flip board, Blocks, Pong, eyes, project dice) are playable by pointer, touch or keyboard (Enter plays or pauses, arrows move). Games pause when the page or tab is hidden, when the visitor leaves Home, when the widget scrolls out of view, or when another game starts. Blocks keeps a best score in storage, and the dice opens a random project. [Portfolio HTML](../../prototypes/portfolio-combined.html#L7049-L7062) [Portfolio HTML](../../prototypes/portfolio-combined.html#L7917-L7960) [Games test](../../tests/unit/games.test.mjs)

## Remembered state and its limits

Theme, glass choice, sound, roadmap ticks, recent searches and the Blocks best score are stored in the browser (`localStorage`) and nowhere else; clearing or blocking storage resets them without breaking the site, and nothing is an account or a server session. Third-party requests are limited to Google Fonts and, on Vercel, same-origin analytics scripts. See [Runtime services](../integrations/runtime-services.md). [Portfolio HTML](../../prototypes/portfolio-combined.html#L6-L80)

## Accessibility and responsiveness

The page is checked from 320 px to 1920 px in both themes, with visible focus rings, `prefers-reduced-motion` and `prefers-reduced-transparency` respected, dialogs inert while closed and focus-trapped while open, and game canvases exposed with labels and keyboard controls. [README](../../README.md#L48-L48) [Portfolio HTML](../../prototypes/portfolio-combined.html#L261-L275) [Portfolio HTML](../../prototypes/portfolio-combined.html#L4032-L4032)

## Running it locally

Serve the repository root with `npx http-server . -p 8080 -c-1` and open `/prototypes/portfolio-combined`; the splash's redirect target is extensionless, which Python's server and `file://` do not resolve. See [Editing the portfolio](editing-the-portfolio.md) and [Routes and site map](../concepts/routes-and-site-map.md). [README](../../README.md#L12-L26)

## The private `/me` boundary

Private material is served from the home server behind a Tailscale-only gate and never published on Vercel or GitHub Pages. See [Hybrid deployment model](../architecture/deployment-model.md). [CONTEXT](../../CONTEXT.md#L55-L70)
