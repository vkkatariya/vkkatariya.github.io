---
type: workflow
title: User-facing application workflow
description: Explains the browser path from the portfolio splash to the static SPA, its section navigation and standalone project links, and the separate Tailscale-only boundary for private /me content.
tags: [portfolio, navigation, deployment, privacy]
verified:
  - by: openwiki/0.9.0
    at: 2026-11-12T14:54:45.447Z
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
  - id: openwiki-source-55831e92f29f8b3e9d43f58b
    resource: repo://vercel.json
generated: { by: "openwiki/0.9.0", at: "2026-11-12T14:54:45.447Z" }
---

# User-facing application workflow

## Overview

The visitor-facing portfolio is currently a static HTML experience, not a server-rendered application. The public root (`index.html`) is an animated splash that hands off to `prototypes/portfolio-combined.html`, the single-document SPA. Its Home, Projects, Roadmap, About, and Me views are switched in the browser; the project applications themselves are separate subdomain services rather than modules hosted by the portfolio. Public delivery is configured as static hosting on Vercel, with GitHub Pages documented as a fallback. See [deployment model](../architecture/deployment-model.md) and [routes and site map](../concepts/routes-and-site-map.md).

## Browser entry and handoff

At `/`, the entry document applies the stored `vk-theme` value when possible and otherwise remains dark. It provides a direct enter link, prefetches the SPA document, and normally redirects automatically: around 650 ms of intro followed by a short fade (about 0.85 seconds total). A `sessionStorage` flag (`vk-intro`) skips the splash on later visits in the same tab. If storage is blocked the intro plays again; reduced-motion preference shortens the wait and suppresses the fade. The script uses `location.replace`, so the splash does not create an extra Back step. A no-JavaScript meta refresh redirects after two seconds, while the visible logo is a direct navigation fallback.

The splash only forwards hashes in its allowlist (`home`, `projects`, `roadmap`, `about`) to the SPA URL. `#stay` deliberately leaves the splash on screen, and other hashes do not become SPA section destinations. Notably, `#me` is not forwarded from the root.

```mermaid
sequenceDiagram
    actor Visitor
    participant Browser
    participant Root as index.html
    participant SPA as portfolio-combined.html
    Visitor->>Browser: Open /
    Browser->>Root: Request splash document
    Root->>Browser: Render enter link; prefetch SPA
    alt #stay
        Browser->>Root: Keep splash visible
    else same-tab intro already seen or timer expires
        Root->>Browser: location.replace(SPA URL + allowed hash)
        Browser->>SPA: Request static application
    end
    Visitor->>Root: Activate logo
    Root->>SPA: Navigate directly
```

## Public routes, sections, and standalone applications

The SPA uses client-side section switching (`showPage(slug)`) rather than a server document for each section. The Projects view is the portfolio's link surface for standalone applications; these run on their own subdomains and own their application state and backend boundary. They are not nested routes or content served by the portfolio. The public Me view is informational placeholder material and does not grant access to private resources.

Vercel `cleanUrls` supports extensionless static document URLs. Its redirects also preserve selected legacy prototype URLs by sending them to SPA sections or the SPA itself. Do not assume that arbitrary paths such as `/projects` are equivalent SPA routes: the dual-deployment notes record that rewrites for those paths are not reliable with this static `framework: null` setup. The root splash and direct SPA URL are the dependable entry points.

Visitor preferences and progress such as theme and Roadmap state are browser-side convenience state, not accounts or server persistence. Clearing or blocking browser storage can remove this state. Remote fonts and analytics resources are optional external dependencies; the core portfolio document remains statically hosted.

## Private `/me` network boundary

Private `/me` material is not part of the public Vercel deployment. The real private counterpart is served separately from the homelab, with Caddy enforcing access before forwarding to a localhost-bound upstream. The reference Caddy configuration matches clients outside Tailscale's `100.64.0.0/10` IPv4 range and returns HTTP 403; accepted traffic is proxied to `localhost:8900`. The alternative is binding the service to the Tailscale IP only. This is a network/reverse-proxy boundary, not a client-side check or password form in the SPA. Never add private `/me` content to the public build or rely on the placeholder view as authentication. See [hosting and network gating](../integrations/hosting-and-network-gating.md).
