---
type: concept
title: Routes and site map
description: Maps the portfolio’s public entrypoints, prototype navigation, redirects, standalone-app destinations, and the private /me network boundary. Distinguishes URLs served by the current static deployment from planned application routes.
tags: [routes, site-map, deployment, portfolio]
verified:
  - by: openwiki/0.9.0
    at: 2026-11-12T14:54:45.447Z
sources:
  - id: openwiki-source-39c3295efc089133e87a9c80
    resource: repo://CONTEXT.md
  - id: openwiki-source-0a08601775c2c8bc024e5462
    resource: repo://docs/design-dual-deployment.md
  - id: openwiki-source-f8d10828394c4129061d5b0e
    resource: repo://index.html
  - id: openwiki-source-c00d0aeb417e6e95db7cab19
    resource: repo://prototypes/portfolio-combined.html
  - id: openwiki-source-55831e92f29f8b3e9d43f58b
    resource: repo://vercel.json
generated: { by: "openwiki/0.9.0", at: "2026-11-12T14:54:45.447Z" }
---

# Routes and site map

## Current serving model

The repository currently serves a static HTML portfolio (Phase 0), not the planned SvelteKit route tree. The production experience starts at `/`: `index.html` is an intro splash which forwards to `/prototypes/portfolio-combined` (the `.html` suffix is omitted because Vercel has `cleanUrls: true`). That single-file SPA contains the portfolio’s page views. Its navigation switches visible sections in-place with `showPage`; these views are hash-linked (`#home`, `#projects`, `#roadmap`, `#about`), rather than independent server routes. The roadmap is a long page with internal anchors.

```mermaid
flowchart TD
    A[GET /: index.html splash] -->|first visit, after intro| B[/prototypes/portfolio-combined]
    A -->|recognized hash: home, projects, roadmap, about| C[SPA URL with matching hash]
    A -->|#stay| D[Keep splash visible]
    B --> E{Client-side showPage}
    E --> H[home]
    E --> P[projects]
    E --> R[roadmap]
    E --> AB[about]
    E --> ME[me placeholder / gate]
```

The root splash recognizes the four public hash names, retains them on forwarding, and does not treat `#me` as a public destination. `#stay` is a preview escape hatch that keeps the splash displayed. The no-JavaScript fallback points directly to the SPA. On repeat visits in the same tab, the intro is skipped using session storage; if storage is blocked, the splash still operates. This behavior is client-side convenience, not route authorization.

## Public portfolio destinations

| Destination | Current behavior / served by |
|---|---|
| `/` | Static `index.html` intro, then forwards to the SPA. |
| `/prototypes/portfolio-combined` | Vercel static file with clean URL; SPA holding the public views and the private-boundary placeholder. |
| `/prototypes/portfolio-combined#home` | Home section; also the default SPA state. |
| `/prototypes/portfolio-combined#projects` | Projects showcase, including links out to standalone projects. |
| `/prototypes/portfolio-combined#roadmap` | Long roadmap view; internal navigation scrolls within the roadmap. |
| `/prototypes/portfolio-combined#about` | About/contact view. |

These are the actual current navigation destinations. `/projects`, `/about`, and `/roadmap` are not currently backed by separate deployed pages: deployment notes report that attempts to use Vercel rewrites with `framework: null` did not make those paths work. Do not infer that conceptual route names in the architecture plan are presently served as clean paths.

## Redirect compatibility

`vercel.json` declares non-permanent redirects (`permanent: false`) for former prototype URLs. `/prototypes/about`, `/prototypes/projects`, and `/prototypes/cs-roadmap` redirect to the corresponding SPA hash sections. Older portfolio prototype names (`/prototypes/portfolio-v4`, `/prototypes/portfolio-prototypev.1`, `/prototypes/portfolio-prototypev.2`) redirect to the combined SPA. Resume aliases (`/prototypes/resume`, `/prototypes/resume-dark`, and the listed `resume-v1`, `resume-v2`, `resume-v3`, `resume-v2-dark`, `resume-v3-dark`) redirect into `/prototypes/resume/` files. The base resume URL resolves to `resume/resume`; clean URL behavior omits the HTML extension.

Redirects are compatibility mappings, not separate portfolio route implementations. Their actual availability depends on the configured Vercel deployment; GitHub Pages does not interpret `vercel.json` as routing configuration.

## Standalone project links

The projects view links to separately operated applications rather than embedding them as portfolio routes. The documented destinations are the homelab dashboard and Finance Buddy, both on private tailnet addresses that are deliberately not named in the public repo. These subdomains have their own hosting and security; the portfolio is a directory/link-out surface, not a monolith hosting those applications. Their actual access requirements are determined by their respective services, not by the portfolio SPA.

## Private `/me` boundary

The SPA includes a `me` section/button, but that prototype content is only an informational placeholder. The intended real `/me/*` material is private and served on athena behind Tailscale network gating, not on the public Vercel site. The gate belongs at the network/reverse-proxy boundary before the upstream; it is not implemented by a page-level password or client-side route check. Do not treat the visible SPA section as access control or publish private material into the public static deployment. This page documents only that boundary, not private content.

## Planned route model and related architecture

`CONTEXT.md` describes a planned SvelteKit model with public routes `/`, `/projects`, `/roadmap`, `/about`, and private `/me/*` paths. Phase 1 is marked not started there, so those route names are a target architecture rather than evidence of current separate route handlers. See [Application and runtime](../architecture/application-and-runtime.md), [Deployment model](../architecture/deployment-model.md), and [Hosting and network gating](../integrations/hosting-and-network-gating.md) for the broader runtime and hosting boundaries.

## Evidence notes

The SPA’s `showPage` accepts `home`, `projects`, `roadmap`, `about`, and `me`, toggles the associated page sections, and resets scroll; `roadmap` changes the shared navigation to its internal navigation. The root splash forwards to the combined SPA and selectively preserves recognized public hash fragments. Vercel’s JSON lists the legacy redirects and clean URL setting. These mechanisms define the distinction between browser-visible views, deployment URL aliases, standalone service links, and the private network-served boundary.
