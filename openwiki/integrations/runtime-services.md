---
type: integration overview
title: Runtime Services and Integrations
description: Maps the external services used by the public portfolio, their configuration and trust boundaries, and what happens when they are unavailable. Distinguishes runtime dependencies from outbound links and deployment infrastructure.
tags: [integrations, runtime, configuration, deployment]
verified:
  - by: openwiki/0.9.0
    at: 2026-11-12T14:26:02.025Z
sources:
  - id: openwiki-source-e4be9c2230d19dd6026c1bb4
    resource: repo://.env.local
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-c00d0aeb417e6e95db7cab19
    resource: repo://prototypes/portfolio-combined.html
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
  - id: openwiki-source-55831e92f29f8b3e9d43f58b
    resource: repo://vercel.json
generated: { by: "openwiki/0.9.0", at: "2026-11-12T14:26:02.025Z" }
---

# Runtime Services and Integrations

## Runtime profile

The public portfolio is a static, single-file HTML application with no server-side runtime, API routes, or build step. Its core navigation, search, theme selection, and roadmap progress work in the browser; roadmap progress and theme preference use browser `localStorage`. There is no application credential configuration: the tracked `.env.local` is Vercel CLI workspace state containing an OIDC token, not an application setting. Treat it as sensitive operational material and never copy the token into documentation, client code, or a public deployment.

The main external runtime dependency is Google Fonts: the page preconnects to `fonts.googleapis.com` and `fonts.gstatic.com` and loads its font stylesheet. If these services are blocked or unavailable, text falls back through CSS font stacks; the application itself remains usable. Other remote URLs are links the visitor may follow, not services required to render or operate the SPA. These include GitHub project/profile links, learning resources, and the private-site URL.

## Boundaries and lifecycle

```mermaid
flowchart TD
  Visitor["Visitor browser"] --> App["Static portfolio HTML"]
  App -->|"font stylesheet request"| Fonts["Google Fonts"]
  App -->|"read and write preferences"| Storage["Browser localStorage"]
  App -->|"optional outbound navigation"| Links["GitHub and resource sites"]
  Links -.->|"not an application API"| App
  Vercel["Vercel static hosting"] -->|"serves files"| Visitor
  Pages["GitHub Pages mirror"] -->|"serves files"| Visitor
```

The diagram separates page-time browser dependencies and optional navigation from the deployment systems that publish the static files. Hosting failures affect reachability, while an external font failure affects presentation only; there is no backend integration whose outage can block application data operations.

## Configuration ownership and operations

`vercel.json` configures Vercel as a static deployment (`framework: null`, repository root as output, clean URLs) and defines compatibility redirects for older prototype and resume URLs. It does not configure application secrets or external API credentials. The README documents Vercel deployment of the public site and a GitHub Pages mirror, both from repository content.

The private `/me` content is deliberately outside these public deployments. The public SPA's `#pg-me` is an information card that says the private site is reachable only from the tailnet (it no longer links to it); actual private content is served from a home server protected at the network layer with Tailscale, as described in the README and `homelab-configs/me-tailscale-caddy.conf`. It is not protected by client-side authentication in this app. The home-server route and its access policy are an independent operational boundary: a failed/private-only service does not supply content to the public SPA, and publishing private content to either public host would violate the boundary.

There is no integration-specific test suite for remote services or credential rotation. Repository checks are HTML linting and Playwright browser tests; the README describes their local commands and CI coverage. Since these integrations are static references rather than API clients, meaningful verification is to check the rendered page and links, font fallback, local browser storage behavior, and deployment/redirect configuration. See [Deployment Model](../architecture/deployment-model.md) and [User-facing Application](../workflows/user-facing-application.md) for related hosting and browser behavior.

## Evidence notes

- The application shape, local storage features, and excluded private content are documented in the [README](../../README.md).
- The static hosting and legacy redirects are declared in [`vercel.json`](../../vercel.json).
- Font loading and external links are visible in [`prototypes/portfolio-combined.html`](../../prototypes/portfolio-combined.html).
- `.env.local` is local Vercel CLI token state; it is not an application environment-variable contract.
