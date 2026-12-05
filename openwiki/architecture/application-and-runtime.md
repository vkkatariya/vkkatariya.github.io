---
type: application architecture
title: Application prototype and runtime
description: Explains how the current portfolio runs as a self-contained HTML document with shared navigation, styling, and in-place page composition, and separates that implementation from the planned SvelteKit scaffold.
tags: [application architecture, browser runtime, prototype, SvelteKit]
verified:
  - by: openwiki/0.9.0
    at: 2026-11-12T14:54:45.447Z
sources:
  - id: openwiki-source-f8d10828394c4129061d5b0e
    resource: repo://index.html
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-c00d0aeb417e6e95db7cab19
    resource: repo://prototypes/portfolio-combined.html
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
  - id: openwiki-source-55831e92f29f8b3e9d43f58b
    resource: repo://vercel.json
generated: { by: "openwiki/0.9.0", at: "2026-11-12T14:54:45.447Z" }
---

# Application prototype and runtime

## Current application shape

The public portfolio is currently implemented as a single, directly served HTML document: [`prototypes/portfolio-combined.html`](../../prototypes/portfolio-combined.html). It contains the page markup, a large shared stylesheet, and browser-side JavaScript in the same file. This is a prototype-style static application, not a running SvelteKit app or server-rendered service. The separate projects linked from it remain external destinations rather than embedded services. [Portfolio HTML](../../prototypes/portfolio-combined.html#L1-L20) [README](../../README.md#L1-L25)

The document composes multiple page surfaces in one DOM and changes the visible surface in place. Its shared top navigation, common theme tokens and component styling, and global browser interactions are shared across those surfaces; page-specific content lives alongside them in the same document. This makes the combined HTML the principal implementation boundary for visual and behavioral changes, rather than a collection of independently built route components. [Portfolio HTML](../../prototypes/portfolio-combined.html#L46-L95)

```mermaid
flowchart TD
    Entry["index.html entry page"] -->|"redirect or enter link"| App["portfolio-combined.html"]
    App --> Shared["shared navigation and styling"]
    Shared --> Pages["in-place page surfaces"]
    App --> Browser["browser-side interactions"]
    App --> Links["external project destinations"]
    Static["committed HTML and assets"] --> Entry
    Static --> App
```

This diagram summarizes the public browser entry and the single-document composition boundary; hosting serves committed static files rather than invoking an application server. [README](../../README.md#L48-L60) [package.json](../../package.json)

## Entrypoint and navigation

The root [`index.html`](../../index.html) is an animated intro/landing gate, not the portfolio application itself. Its direct enter link targets `/prototypes/portfolio-combined`; JavaScript redirects there after the intro, while a session marker can skip the animation on repeat visits in the same tab. Recognized page hashes are forwarded to the combined document, `/#stay` holds the intro for preview, and a meta refresh provides a fallback when JavaScript is unavailable. Reduced-motion preference affects the intro animation. [index.html](../../index.html#L30-L36) [index.html](../../index.html#L119-L140)

Inside the combined document, navigation is in-place rather than a set of independently loaded framework routes. The shared navigation and page-switching logic coordinate which surface is shown and reflect the active selection; therefore changes to page identity or navigation should be checked against the entry page's hash forwarding and the host's URL compatibility rules. [Portfolio HTML](../../prototypes/portfolio-combined.html#L1-L300) [README](../../README.md#L48-L60)

## Shared styling and browser state

The stylesheet defines shared CSS custom properties for colors, typography, surfaces, and theme variants, then applies them to navigation and page components. Dark styling is the default; persisted local theme preference can add the `light` class before the page is rendered. Access to browser storage is guarded, so blocked storage leaves the page in its dark default instead of preventing startup. The document also includes reduced-motion rules and visible keyboard focus styling as shared behavior. [Portfolio HTML](../../prototypes/portfolio-combined.html#L1-L20) [Portfolio HTML](../../prototypes/portfolio-combined.html#L46-L190)

This state belongs to the browser document, not to a server-side session or a backend API. The root intro's session marker and the portfolio's theme preference are distinct browser storage concerns. Avoid treating a client-side display choice or informational profile content as an access-control boundary. [index.html](../../index.html#L119-L140) [Portfolio HTML](../../prototypes/portfolio-combined.html#L1-L20) [README](../../README.md#L50-L60)

## Hosting, tooling, and migration boundary

The current app is served as static repository content. The npm build command is intentionally a no-op; the documented development approach serves the checked-in files directly. HTML linting and Playwright browser tests provide checks, while continuous integration runs those checks against the static surfaces. These are not a Svelte compiler or production bundle pipeline. [package.json](../../package.json) [README](../../README.md#L62-L83) [README](../../README.md#L98-L111)

Vercel and GitHub Pages are static hosting/release paths, not application runtimes. Vercel clean-URL and redirect configuration preserves compatibility URLs; the root entry, extensionless application URL, and forwarded hashes consequently form a user-visible URL contract. The actual private `/me` content is served separately from a home server reachable over Tailscale; it is not supplied by this public static application. [vercel.json](../../vercel.json#L1-L16) [README](../../README.md#L48-L60)

The repository describes SvelteKit as intended future work, not the current architecture. A future scaffold should be treated as a migration target: until it is implemented, the combined HTML remains the source of truth for public page composition, shared browser styling, and interaction behavior. Plan any migration explicitly for the existing entry/hash/clean-URL behavior and shared theme/navigation behavior rather than assuming framework routes already exist. [README](../../README.md#L117-L130) [package.json](../../package.json)
