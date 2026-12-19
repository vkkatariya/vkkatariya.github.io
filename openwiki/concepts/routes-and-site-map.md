---
type: concept
title: Routes and site map
description: The five in-app sections addressed by URL hash, the two resume pages, the sixteen vercel.json redirects from moved or removed URLs, the private /me boundary, and a map of the tracked repository.
tags: [routes, site-map, redirects, vercel, resume, me]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-19T18:36:07.811Z
sources:
  - id: openwiki-source-39c3295efc089133e87a9c80
    resource: repo://CONTEXT.md
  - id: openwiki-source-f8d10828394c4129061d5b0e
    resource: repo://index.html
  - id: openwiki-source-55831e92f29f8b3e9d43f58b
    resource: repo://vercel.json
generated: { by: "claude-code", at: "2026-12-19T18:36:07.811Z" }
---

# Routes and site map

**Mental model:** one real URL, `/`, plus hash sections. The site is static (Phase 0), not the planned SvelteKit route tree: `/` serves `index.html` with Home active from the first paint, the app shows one of five sections in place, and `/projects`, `/about` and `/roadmap` exist only as hashes and as redirects from old URLs. `vercel.json` has no rewrites (GitHub Pages could not honour them). [index.html](../../index.html#L2-L2) [vercel.json](../../vercel.json#L1-L5)

```mermaid
mindmap
  root((vishal-katariya.com))
    Home
      live clock and flip board
      Blocks, Pong, eyes, dice
      glass settings widget
      featured project
    Projects
      8 case studies
      links to standalone apps
    Roadmap
      11 topics with a modal each
      timeline and resources
      10 career paths
    About
      bio and education
      skills, languages, contact
      CV download
    Me
      static card only
      real content is private
    Resume
      light page
      dark page
```

## Routes

| Destination | What it is | Where it is served |
|---|---|---|
| `/` or `#home` | Home dashboard; the default when there is no hash | Vercel and Pages |
| `#projects` | eight case studies; cards link out to apps that run on private hosts | Vercel and Pages |
| `#roadmap` | learning roadmap with its own top bar in place of the shared navigation | Vercel and Pages |
| `#about` | bio, education, skills, contact, CV download (`assets/cv.pdf`) | Vercel and Pages |
| `#me` | a static card that only points at the private gate | Vercel and Pages; real `/me/*` is on the home server over Tailscale |
| `/prototypes/resume/resume`, `/prototypes/resume/resume-dark` | standalone A4 resume pages | Vercel and Pages |

Valid ids are the `ROUTES` list (`home, projects, roadmap, about, me`); anything else, or no hash, means Home. In-site links push a `#section` history entry; jumps that scroll to an item (search results, the dice, "view all") keep the URL. The private page is never in the search index. [index.html](../../index.html#L5961-L5962) [index.html](../../index.html#L6294-L6345) [README](../../README.md#L28-L48)

## Redirects (16 in `vercel.json`)

| Old URL | Goes to | Kind |
|---|---|---|
| `/prototypes/portfolio-combined`, `….html` | `/` | permanent |
| `/prototypes/assets/:path*` | `/assets/:path*` | permanent |
| `/prototypes/resume`, `/resume-dark` | the files under `prototypes/resume/` | temporary |
| `/prototypes/about`, `/projects`, `/cs-roadmap` | `/#about`, `/#projects`, `/#roadmap` | temporary |
| `/prototypes/portfolio-v4`, `portfolio-prototypev.1`, `.2` | `/` | temporary |
| `/prototypes/resume-v1`, `-v2`, `-v3`, `-v2-dark`, `-v3-dark` | the current light or dark resume | temporary |

That is 3 permanent and 13 temporary entries. A spec fails if a removed or moved page returns 404 or if an old resume URL redirects to a page that does not exist. A SvelteKit migration has to keep every one of them. [vercel.json](../../vercel.json#L5-L86) [legacy spec](../../tests/e2e/phone-and-legacy.spec.js#L73-L90)

## The private `/me` boundary

The `me` section and the `/#me` hash are informational: the card enforces nothing. The real `/me/*` material is never in the public build and is served from the home server behind Tailscale. The Projects section links to separately operated apps and this wiki does not name their hosts. See [Hybrid deployment model](../architecture/deployment-model.md) and [Hosting and network gating](../integrations/hosting-and-network-gating.md). [CONTEXT](../../CONTEXT.md#L53-L68)

## Repository map

```text
index.html            the app (served at /)
assets/               logos, favicons, og-image, cv.pdf, manifest, fonts/ (7 woff2 + fonts.css)
prototypes/resume/    resume.html, resume-dark.html
vercel.json           redirects, security and cache headers
.vercelignore         what Vercel and the Pages mirror leave out
tests/unit/           node:test modules loaded from index.html
tests/e2e/            Playwright specs and guard specs
homelab-configs/      Caddy reference for the private gate
.github/workflows/    ci.yml, pages.yml, devlog.yml, openwiki-update.yml
tasks/                todo.md, DEVLOG.md, lessons.md
docs/, openwiki/      design notes and this wiki (both kept out of deploys)
```

## Planned route model

`CONTEXT.md` describes a SvelteKit model with public `/`, `/projects`, `/roadmap`, `/about` and private `/me/*`. Phase 1 is marked not started, so that is a target, not current behaviour. See [Application and runtime](../architecture/application-and-runtime.md) and [User-facing application](../workflows/user-facing-application.md). [CONTEXT](../../CONTEXT.md#L21-L41)
