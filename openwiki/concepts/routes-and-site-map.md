---
type: "Reference"
title: "Routes and site map"
openwiki_generated: true
verified:
  - by: openwiki/0.9.0
    at: 2026-12-07T20:22:03.742Z
sources:
  - id: openwiki-source-39c3295efc089133e87a9c80
    resource: repo://CONTEXT.md
  - id: openwiki-source-0a08601775c2c8bc024e5462
    resource: repo://docs/design-dual-deployment.md
  - id: openwiki-source-f8d10828394c4129061d5b0e
    resource: repo://index.html
  - id: openwiki-source-487b28a029edcfe1e7c016b0
    resource: repo://tasks/DEVLOG.md
  - id: openwiki-source-55831e92f29f8b3e9d43f58b
    resource: repo://vercel.json
generated: { by: "claude-code", at: "2026-12-07T20:22:03.742Z" }
---


# Routes and site map

## Current serving model

The site is static (Phase 0), not the planned SvelteKit route tree. `/` serves `index.html`, the whole app, directly: Home is active from the first paint, with no splash page, intro or redirect in front of it. The app shows one of five sections in place, addressed by a URL hash. There are no separate deployed pages for `/projects`, `/about` or `/roadmap`, and `vercel.json` has no rewrites (GitHub Pages could not honour them anyway): those names exist only as hash sections and as redirects from old URLs. The app used to live at `/prototypes/portfolio-combined` behind an entry splash; both are gone and that URL, with the old `/prototypes/assets/*` URLs, redirects permanently. [index.html](../../index.html#L1-L2) [vercel.json](../../vercel.json#L1-L20)

```mermaid
flowchart TD
    A["GET / : index.html, Home active"] --> E{"navigation"}
    A -->|"hash: home, projects, roadmap, about, me"| E
    E --> H[home]
    E --> P[projects]
    E --> R[roadmap]
    E --> AB[about]
    E --> ME["me: static card"]
    O["/prototypes/portfolio-combined(.html)"] -->|"308"| A
    X["/prototypes/resume"] -->|"307"| RS["/prototypes/resume/resume"]
    Y["/prototypes/about | projects | cs-roadmap"] -->|"307"| E
```

## Sections inside the app

| Destination | What it is |
|---|---|
| `/` (or `#home`) | Home: the widget dashboard; the default when there is no hash |
| `#projects` | Eight case studies; project cards link out to the standalone apps, which run on their own private hosts |
| `#roadmap` | The learning roadmap: 11 topics (a modal each), timeline, resources, career paths; its own top bar replaces the shared navigation |
| `#about` | Bio, education, skills, languages, contact, CV download |
| `#me` | A static card that only points at the private gate |

The valid ids are the `ROUTES` list `home, projects, roadmap, about, me`; navigation ignores anything else, and an unknown or empty hash means Home. In-site navigation links push a `#section` history entry (so Back, Forward and reload follow the visible page), while jumps that scroll to an item (search results, the dice, "view all") keep the URL. A deep link such as `/#projects` lands on that section on load, and the active page is also written on `<html>` as `data-page`. See [Application and runtime](../architecture/application-and-runtime.md). [index.html](../../index.html#L6005-L6006) [index.html](../../index.html#L6338-L6390) [index.html](../../index.html#L7634-L7646) [index.html](../../index.html#L7761-L7775) [index.html](../../index.html#L7966-L7966)

## Resume pages

Only two resume pages exist now: `/prototypes/resume/resume` (light) and `/prototypes/resume/resume-dark`. The CV PDF is a separate asset in `assets/`. [README](../../README.md#L45-L48)

## Redirects for moved pages

`vercel.json` declares three permanent redirects: `/prototypes/portfolio-combined` and `/prototypes/portfolio-combined.html` to `/`, and `/prototypes/assets/:path*` to `/assets/:path*`, so old links to the app and its assets keep working. It also declares 13 non-permanent (`permanent: false`) redirects. `/prototypes/resume` and `/prototypes/resume-dark` point at the files in `resume/`; `/prototypes/about`, `/prototypes/projects` and `/prototypes/cs-roadmap` point at the matching SPA hash; the old portfolio prototype names (`portfolio-v4`, `portfolio-prototypev.1`, `portfolio-prototypev.2`) point at `/`; and the retired `resume-v1`, `-v2`, `-v3` and the `-v2-dark` and `-v3-dark` URLs redirect to the surviving resume pages. They are compatibility mappings, not route implementations, and GitHub Pages does not read `vercel.json`. [vercel.json](../../vercel.json#L5-L86)

## Standalone project links

The Projects section links to separately operated applications (a homelab dashboard and a finance tracker) rather than embedding them; they live on private hosts that this wiki deliberately does not name. [CONTEXT](../../CONTEXT.md#L5-L17) [CONTEXT](../../CONTEXT.md#L43-L46)

## The private `/me` boundary

The SPA's `me` section and the `/#me` hash are informational only. The real `/me/*` material is never in the public build and is served from the home server behind Tailscale; the page-level card does not enforce anything. The private page is never indexed by site search. See [Hybrid deployment model](../architecture/deployment-model.md). [CONTEXT](../../CONTEXT.md#L53-L68) [index.html](../../index.html#L6005-L6006) [index.html](../../index.html#L6067-L6070)

## Planned route model

`CONTEXT.md` describes a SvelteKit model with public routes `/`, `/projects`, `/roadmap`, `/about` and private `/me/*`. Phase 1 is marked not started, so those names are a target, not current behaviour; a migration must keep the redirects above. See also [User-facing application](../workflows/user-facing-application.md). [CONTEXT](../../CONTEXT.md#L27-L41) [CONTEXT](../../CONTEXT.md#L222-L222)
