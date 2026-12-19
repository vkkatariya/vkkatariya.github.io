---
type: Reference
title: Hosting and network gating
description: What Vercel and GitHub Pages each serve, the security and cache headers in vercel.json, and how private /me access is enforced at the network layer rather than in the page.
tags: [hosting, vercel, github-pages, headers, csp, caddy, tailscale, security]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-19T18:36:07.811Z
sources:
  - id: openwiki-source-5f219f204b3e870beec929d9
    resource: repo://.github/workflows/pages.yml
  - id: openwiki-source-39c3295efc089133e87a9c80
    resource: repo://CONTEXT.md
  - id: openwiki-source-0a08601775c2c8bc024e5462
    resource: repo://docs/design-dual-deployment.md
  - id: openwiki-source-2708973493eb13b0797ac8af
    resource: repo://homelab-configs/me-tailscale-caddy.conf
  - id: openwiki-source-e978ab0beec3618366334a13
    resource: repo://tests/e2e/index.spec.js
  - id: openwiki-source-55831e92f29f8b3e9d43f58b
    resource: repo://vercel.json
generated: { by: "claude-code", at: "2026-12-19T18:36:07.811Z" }
---

# Hosting and network gating

**Mental model:** two trust zones. The public static site is the same files on two hosts; anything private lives on a different machine and is guarded by the network, never by the page. For the overall picture see [Hybrid deployment model](../architecture/deployment-model.md); this page covers the concrete configuration and what it does and does not guarantee.

```mermaid
flowchart LR
    V["Visitor"] --> Vercel["Vercel: static tree + vercel.json headers"]
    V --> Pages["GitHub Pages mirror: no custom headers"]
    T["Tailnet client"] --> Caddy["Caddy on the home server"]
    O["Non-tailnet client"] --> Caddy
    Caddy -->|"allowed"| Up["Loopback upstream :8900"]
    Caddy -->|"403"| X["Denied"]
```

## Two trust zones

The public site is delivered by Vercel (with a GitHub Pages mirror); private `/me` services are meant for the home server behind Tailscale. The Caddy file is a reference snippet to place on that server, so its presence in the repository proves nothing about what is actually running there. [CONTEXT](../../CONTEXT.md#L31-L68) [Caddy reference](../../homelab-configs/me-tailscale-caddy.conf#L1-L5)

## Vercel: what `vercel.json` enforces

The file declares a static deployment (`framework: null`, `outputDirectory: "."`, `cleanUrls: true`), three permanent and 13 non-permanent redirects for moved pages (see [Routes and site map](../concepts/routes-and-site-map.md)), one header block for every path and three per-path cache rules. It contains no authentication, deployment-protection setting or private-route rule. [vercel.json](../../vercel.json#L1-L5) [vercel.json](../../vercel.json#L87-L145)

| Header | Value (summary) |
|---|---|
| `Content-Security-Policy` | `default-src 'self'`; scripts and styles `'self'` plus `'unsafe-inline'` (the app is one file); fonts `'self'`; images `'self'` and `data:`; `connect-src 'self'`; `frame-ancestors 'none'`; `base-uri`, `form-action`, `object-src` set to none |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | camera, microphone and geolocation disabled |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` |
| `Cross-Origin-Opener-Policy` | `same-origin` |

| Path | `Cache-Control` |
|---|---|
| `/` | `public, max-age=60, stale-while-revalidate=3600` (new HTML reaches visitors within about a minute) |
| `/assets/:file` | one day, plus a week of stale-while-revalidate |
| `/assets/fonts/:file` | `public, max-age=31536000, immutable` (the font files never change under the same name) |

The CSP lets no third-party host in: the fonts are self-hosted (a test checks that the CSP names no Google hosts and keeps `font-src 'self'`), and the only extra scripts are Vercel's own same-origin analytics and speed-insights endpoints under `/_vercel/`. `connect-src 'self'` fits an app that makes no network requests of its own. These headers apply on Vercel only, because GitHub Pages cannot set response headers. [vercel.json](../../vercel.json#L88-L118) [index.html](../../index.html#L149-L155) [Spec](../../tests/e2e/index.spec.js#L85-L90)

## GitHub Pages

`.github/workflows/pages.yml` runs on pushes to `main` that touch `index.html`, `assets/**` or `prototypes/**` (or manually). It lints and unit-tests, deletes every path `.vercelignore` lists (Pages ignores that file), uploads the tree and deploys. A smoke test then checks the live page: the root answers 200, the server is GitHub and not Vercel, and the expected section ids and widget markup are present. [Workflow](../../.github/workflows/pages.yml#L1-L10) [Workflow](../../.github/workflows/pages.yml#L21-L67) [Workflow](../../.github/workflows/pages.yml#L69-L155)

## Private service: the Caddy pattern

```mermaid
sequenceDiagram
    participant C as Client
    participant P as Caddy on the home server
    participant U as Loopback upstream
    C->>P: request for a private path
    alt source address inside the Tailscale ranges
        P->>U: reverse proxy to 127.0.0.1:8900
        U-->>C: response
    else any other source
        P-->>C: 403, Tailscale required
    end
```

`homelab-configs/me-tailscale-caddy.conf` uses a negated `remote_ip` matcher over the Tailscale ranges (IPv4 `100.64.0.0/10`, IPv6 `fd7a:115c:a1e0::/48`) and answers `403` to every other source before reverse-proxying to a loopback upstream on `127.0.0.1:8900`. [Caddy reference](../../homelab-configs/me-tailscale-caddy.conf#L6-L24)

The alternative is to bind the static server to the Tailscale IP only and proxy to it. The matcher is then optional, but the upstream must never listen on `0.0.0.0` or a public interface. Caddy's reverse proxy with automatic HTTPS is still the recommended production path. [Caddy reference](../../homelab-configs/me-tailscale-caddy.conf#L26-L33)

The boundary is the network and proxy layer, not page JavaScript or a page-level password, and `/me` content is never part of the public build. The matcher classifies source addresses only: it does not implement Tailnet ACL policy or identity-based authorisation. [CONTEXT](../../CONTEXT.md#L55-L68) [Caddy reference](../../homelab-configs/me-tailscale-caddy.conf#L36-L40)

## Verification

The repository cannot show what is live. Check the Caddy configuration actually loaded on the home server, the upstream and its bind address, hostname and TLS, and the Tailnet policy in those systems; a 403 from Caddy is the intended result for a non-Tailnet request. For the public site, check the Vercel domains and branch settings and the latest deployment.

## Related pages

- [Hybrid deployment model](../architecture/deployment-model.md)
- [Routes and site map](../concepts/routes-and-site-map.md)
- [Runtime services](runtime-services.md)
