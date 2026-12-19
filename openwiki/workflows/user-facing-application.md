---
type: workflow
title: User-facing application
description: What a visitor can do on the site - move between the five sections, search, open roadmap topics, change theme and glass, play the Home widgets, use sound - organised by journey and traced to the modules that serve each action.
tags: [visitor, search, overlays, theme, glass, roadmap, games, sound, accessibility]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-19T18:36:07.811Z
sources:
  - id: openwiki-source-39c3295efc089133e87a9c80
    resource: repo://CONTEXT.md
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
generated: { by: "claude-code", at: "2026-12-19T18:36:07.811Z" }
---

# User-facing application

**Mental model:** one page, five sections, a few stackable overlays. A visitor lands on Home, moves between sections without a reload, can open at most a search dialog or a roadmap dialog on top, and everything they change (theme, glass, sound, ticks, recent searches, best score) is remembered in the browser only.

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

## Journey 1: arrive and move around

`/` serves the app directly: Home is active in the markup, the theme is restored before first paint, and old prototype URLs redirect to `/`. One page switches five sections in place through the navigation module; the URL hash follows in-site navigation so Back, Forward and reload work, and jumps that scroll to an item (a search result, the dice, "view all") keep the current URL. The public Me section is a static card that says the private section is reachable only from the tailnet; it enforces nothing, because private content is served separately behind a network gate. [README](../../README.md#L8-L10) [index.html](../../index.html#L1-L3) [Navigation](../../index.html#L6294-L6345) [README](../../README.md#L28-L38) [CONTEXT](../../CONTEXT.md#L55-L68)

| Section | What a visitor gets |
|---|---|
| Home | a widget dashboard: flip board and clock, identity, a decorative activity grid, Blocks, Pong, eyes that follow the pointer, a project dice, the "try the glass" control, a career timeline and an index of all projects |
| Projects | eight case studies with diagrams and key numbers; links go out to repositories and to separately hosted apps |
| Roadmap | 11 topics (each opens a dialog), a timeline, resources and career paths |
| About | bio, education, skills, languages, contact and a CV download |
| Me | a static card |

## Journey 2: find something (search)

Ctrl/Cmd + K or `/` opens a ranked, typo-tolerant search over pages, projects, roadmap topics, career paths and some page text, with page filters, highlighted matches and snippets, and the last five searches as suggestions. Arrow keys move through results, Enter opens one (navigating to its page and then scrolling to the item once the page has settled), and Escape closes the dialog and returns focus. The private Me page is never indexed. [Search session](../../index.html#L6123-L6130) [Search UI](../../index.html#L7726-L7743) [Shortcuts](../../index.html#L7884-L7893) [Indexing](../../index.html#L6026-L6026)

```mermaid
stateDiagram-v2
    [*] --> Closed
    Closed --> SearchOpen: Ctrl/Cmd+K, slash, or search button
    SearchOpen --> Closed: Escape, backdrop click, or close button
    SearchOpen --> Closed: Enter opens a result, then scroll to item
    Closed --> TopicOpen: open a roadmap topic
    TopicOpen --> Closed: Escape or close
    note right of SearchOpen: focus trapped, background scroll locked
    note right of Closed: focus returns to the opener
```

The overlay manager owns this lifecycle for both dialogs: it traps focus, locks background scroll with a reference count, keeps a closed dialog inert, restores focus to the opener and closes the topmost dialog on Escape. The slash shortcut is ignored while typing in a field or while another dialog is open. [Overlay manager](../../index.html#L6347-L6420) [Instance](../../index.html#L7294-L7300) [Modal](../../index.html#L7302-L7302) [Search registration](../../index.html#L7865-L7865)

## Journey 3: learn (roadmap)

Each topic opens an accessible dialog managed by the overlay manager. A checkbox ticks a topic as done; the count, percent and "x / 11" totals update from the topic list and the saved ticks survive a reload. Ticks still count for the visit when browser storage is blocked. [Progress](../../index.html#L6936-L6958) [Tick handler](../../index.html#L7217-L7221) [Roadmap test](../../tests/unit/roadmap.test.mjs#L35-L63)

## Journey 4: make it yours (theme, glass, sound)

The theme toggle switches dark and light and remembers the choice. The "try the glass" widget turns the glass look off, changes its strength (light, medium, strong) or the backdrop (glow, shapes, plain); it shows itself as unavailable where the browser cannot draw glass or the visitor asks for reduced transparency. All of it goes through Appearance and is saved. Sound is off until the visitor presses the floating sound button (shown on Home only, hidden while search is open); the choice is remembered, and sounds are synthesised in the browser and silent while the page is hidden. [Theme button](../../index.html#L7071-L7072) [Glass control](../../index.html#L7930-L7930) [Sound board](../../index.html#L7036-L7040) [Sound button CSS](../../index.html#L3449-L3452) [Appearance](../../index.html#L85-L146)

## Journey 5: play (Home widgets)

The Home widgets (flip board, Blocks, Pong, eyes, project dice) work by pointer, touch or keyboard (Enter plays or pauses, arrows move). The widget host pauses all of them when the page or tab is hidden or the visitor leaves Home, and a canvas widget also pauses when it scrolls out of view; starting one game stops another. [Widget host](../../index.html#L6455-L6475) [Wiring](../../index.html#L7649-L7656) [Canvas visibility](../../index.html#L8070-L8075)

## Which module serves which action

| Visitor action | Module | Notes |
|---|---|---|
| Click a nav link, Back, reload | navigation (`createNavigation`) plus the history adapter | writes `data-page`, shows the page, scrolls to top |
| Ctrl/Cmd + K, slash, search button | `createSearchSession` plus the overlay manager | ranked docs from the catalog; Me excluded |
| Open a roadmap topic | overlay manager (`modal`) | focus trapped, scroll locked |
| Tick a topic | `createRoadmapProgress` and the Preference Store | held in memory even if storage is blocked |
| Toggle theme or glass | Appearance | persisted; media queries respected |
| Press the sound button, play a game | `createSoundBoard` | unlocks audio on first gesture; silent while hidden |
| Pause or resume a game | `createWidgetHost` | route, visibility and appearance subscribers |
| Roll the project dice | `createProjectDice` | start, finish and cancel a roll |

See [Core modules](../architecture/core-modules.md) for the interfaces and [Application and runtime](../architecture/application-and-runtime.md) for the boot order.

## Remembered state and its limits

Theme, glass choice, sound, roadmap ticks, recent searches and the Blocks best score are stored in the browser (`localStorage`) and nowhere else; clearing or blocking storage resets them without breaking the site, and nothing is an account or a server session. The fonts are self-hosted, so the only extra requests are, on Vercel, deferred same-origin analytics scripts. See [Runtime services](../integrations/runtime-services.md). [Preference Store](../../index.html#L9-L80) [Storage](../../index.html#L129-L135) [README](../../README.md#L48-L49) [Scripts](../../index.html#L148-L155)

## Accessibility and responsiveness

The page is checked from 320 px to 1920 px in both themes, with visible focus rings, `prefers-reduced-motion` and `prefers-reduced-transparency` respected, dialogs inert while closed and focus-trapped while open, and game canvases exposed with labels and keyboard controls. [README](../../README.md#L47-L47) [Reduced transparency](../../index.html#L3297-L3297) [Blocks canvas](../../index.html#L3725-L3725) [Pong canvas](../../index.html#L3751-L3751)

## Running it locally

Serve the repository root with `npx http-server . -p 8080 -c-1` and open `http://localhost:8080/`; any static server works, but `file://` does not, because the app links assets by relative path and the resume pages by absolute `/assets/...`. See [Editing the portfolio](editing-the-portfolio.md) and [Routes and site map](../concepts/routes-and-site-map.md). [README](../../README.md#L12-L26)

## The private `/me` boundary

Private material is served from the home server behind a Tailscale-only gate and never published on Vercel or GitHub Pages. See [Hybrid deployment model](../architecture/deployment-model.md). [CONTEXT](../../CONTEXT.md#L55-L68)
