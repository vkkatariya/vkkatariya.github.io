---
type: concept
title: Routes and site map
description: Every URL the site answers today - the intro splash, the single-page app and its hash sections, the resume pages, redirects for moved pages - plus the private /me boundary and the planned SvelteKit route model.
tags: [routes, site-map, redirects, hash-routing, vercel, resume]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-06T20:47:10.280Z
sources:
  - id: openwiki-source-39c3295efc089133e87a9c80
    resource: repo://CONTEXT.md
  - id: openwiki-source-0a08601775c2c8bc024e5462
    resource: repo://docs/design-dual-deployment.md
  - id: openwiki-source-f8d10828394c4129061d5b0e
    resource: repo://index.html
  - id: openwiki-source-c00d0aeb417e6e95db7cab19
    resource: repo://prototypes/portfolio-combined.html
  - id: openwiki-source-487b28a029edcfe1e7c016b0
    resource: repo://tasks/DEVLOG.md
  - id: openwiki-source-55831e92f29f8b3e9d43f58b
    resource: repo://vercel.json
generated: { by: "claude-code", at: "2026-12-06T20:47:10.280Z" }
---

# Routes and site map

## Current serving model

The site is static (Phase 0), not the planned SvelteKit route tree. The production experience starts at `/`: `index.html` is an intro splash that forwards to `/prototypes/portfolio-combined` (the `.html` suffix is dropped by Vercel's clean URLs). The app then shows one of five sections in place, addressed by a URL hash. There are no separate deployed pages for `/projects`, `/about` or `/roadmap`: a project note records that Vercel rewrites with `framework: null` did not apply, so those names exist only as hash sections and as redirects from old URLs. [index.html](../../index.html#L36-L39) [vercel.json](../../vercel.json#L1-L5) [DEVLOG](../../tasks/DEVLOG.md#L1583-L1585)

```mermaid
flowchart TD
    A["GET / : index.html splash"] -->|"after ~0.65 s, or at once on a repeat visit"| B["/prototypes/portfolio-combined"]
    A -->|"hash: home, projects, roadmap, about, me"| C["same URL with that hash"]
    A -->|"#stay"| D["splash stays"]
    B --> E{"route coordinator"}
    E --> H[home]
    E --> P[projects]
    E --> R[roadmap]
    E --> AB[about]
    E --> ME["me: static card"]
    X["/prototypes/resume"] --> RS["/prototypes/resume/resume"]
```

## Entry splash forwarding

The splash recognises the five section names, adds the hash to its destination so `vishal-katariya.com/#projects` lands on Projects, shows without redirecting on `/#stay`, and skips straight to the app for a visit already seen in the same tab (a `vk-intro` flag in `sessionStorage`; blocked storage means it always plays). A `<noscript>` meta refresh sends visitors without JavaScript to the app after two seconds. [index.html](../../index.html#L128-L147) [index.html](../../index.html#L36-L39)

## Sections inside the app

| Destination | What it is |
|---|---|
| `/prototypes/portfolio-combined` (or `#home`) | Home: the widget dashboard; the default when there is no hash |
| `#projects` | Eight case studies; project cards link out to the standalone apps, which run on their own private hosts |
| `#roadmap` | The learning roadmap: 11 topics (a modal each), timeline, resources, career paths; its own top bar replaces the shared navigation |
| `#about` | Bio, education, skills, languages, contact, CV download |
| `#me` | A static card that only points at the private gate |

The valid ids are the `ROUTES` list `home, projects, roadmap, about, me`; the coordinator ignores anything else, and an unknown hash leaves Home showing. In-site navigation links push a `#section` history entry (so Back, Forward and reload follow the visible page), while jumps that scroll to an item (search results, the dice, "view all") keep the URL. An empty hash, for example Back to the entry the visitor landed on, means Home. See [Application and runtime](../architecture/application-and-runtime.md). [Portfolio HTML](../../prototypes/portfolio-combined.html#L6266-L6267) [Portfolio HTML](../../prototypes/portfolio-combined.html#L7700-L7727) [Portfolio HTML](../../prototypes/portfolio-combined.html#L7894-L7907)

## Resume pages

Only two resume pages exist now: `/prototypes/resume/resume` (light) and `/prototypes/resume/resume-dark`. The CV PDF is a separate asset. [README](../../README.md#L47-L47)

## Redirects for moved pages

`vercel.json` declares 13 non-permanent (`permanent: false`) redirects. `/prototypes/resume` and `/prototypes/resume-dark` point at the files in `resume/`; `/prototypes/about`, `/prototypes/projects` and `/prototypes/cs-roadmap` point at the matching SPA hash; the old portfolio prototype names (`portfolio-v4`, `portfolio-prototypev.1`, `portfolio-prototypev.2`) point at the SPA root; and the retired `resume-v1`, `-v2`, `-v3` and the `-v2-dark` and `-v3-dark` URLs now redirect to the surviving resume pages. They are compatibility mappings, not route implementations, and GitHub Pages does not read `vercel.json`. [vercel.json](../../vercel.json#L5-L71)

## Standalone project links

The Projects section links to separately operated applications (a homelab dashboard and a finance tracker) rather than embedding them; they live on private hosts that this wiki deliberately does not name. [CONTEXT](../../CONTEXT.md#L5-L17) [CONTEXT](../../CONTEXT.md#L43-L46)

## The private `/me` boundary

The SPA's `me` section and the `/#me` hash are informational only. The real `/me/*` material is never in the public build and is served from the home server behind Tailscale; the page-level card does not enforce anything. The private page is never indexed by site search. See [Hybrid deployment model](../architecture/deployment-model.md). [CONTEXT](../../CONTEXT.md#L53-L70) [Portfolio HTML](../../prototypes/portfolio-combined.html#L6325-L6341)

## Planned route model

`CONTEXT.md` describes a SvelteKit model with public routes `/`, `/projects`, `/roadmap`, `/about` and private `/me/*`. Phase 1 is marked not started, so those names are a target, not current behaviour; a migration must keep the splash forwarding and the redirects above. See also [User-facing application](../workflows/user-facing-application.md). [CONTEXT](../../CONTEXT.md#L27-L41) [CONTEXT](../../CONTEXT.md#L222-L222)
