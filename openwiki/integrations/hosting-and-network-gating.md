---
type: "Reference"
title: "Hosting and network gating"
openwiki_generated: true
verified:
  - by: openwiki/0.9.0
    at: 2026-12-07T20:22:03.742Z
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
generated: { by: "claude-code", at: "2026-12-07T20:22:03.742Z" }
---


# Hosting and network gating

For the overall picture see [Hybrid deployment model](../architecture/deployment-model.md); this page covers the concrete configuration and what it does and does not guarantee.

## Two trust zones

The public static site is delivered by Vercel (and mirrored on GitHub Pages); private `/me` material is served separately from the home server behind Tailscale. The Caddy file is a reference snippet to place on that server; its presence here proves nothing about what is running there. [CONTEXT](../../CONTEXT.md#L31-L68) [Design note](../../docs/design-dual-deployment.md#L1-L7)

```mermaid
flowchart LR
    Public["Public visitor"] --> Vercel["Vercel static site + headers"]
    Public --> Pages["GitHub Pages mirror (no custom headers)"]
    Tailnet["Tailnet client"] --> Caddy["Caddy on athena"]
    Outside["Non-tailnet client"] --> Caddy
    Caddy -->|"403 outside Tailscale ranges"| Denied["Denied"]
    Caddy -->|"allowed"| Service["Loopback upstream :8900"]
```

## Vercel: what `vercel.json` enforces

The file declares a static deployment (`framework: null`, `outputDirectory: "."`, `cleanUrls: true`), three permanent and 13 non-permanent redirects for moved pages (see [Routes and site map](../concepts/routes-and-site-map.md)), one header block for every path, and per-path cache headers:

| Header | Value (summary) |
|---|---|
| `Content-Security-Policy` | `default-src 'self'`; scripts `'self'` plus `'unsafe-inline'` (the app is one file with inline scripts); styles `'self'` and inline; fonts `'self'` only; images `'self'` and `data:`; `connect-src 'self'`; `frame-ancestors 'none'`; `base-uri`, `form-action` and `object-src` locked down |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | camera, microphone and geolocation disabled |
| `Cache-Control` | `/`: `public, max-age=60, stale-while-revalidate=3600`; `/assets/:file`: one day plus a week of stale-while-revalidate; `/assets/fonts/:file`: `public, max-age=31536000, immutable` |

The CSP permits no third-party hosts at all: the fonts are self-hosted (a test checks that the CSP names no Google hosts and allows only `font-src 'self'`), and the only extra scripts are Vercel's own same-origin analytics and speed-insights endpoints (`/_vercel/...`). `connect-src 'self'` matches the app, which makes no network requests of its own. These headers are Vercel-only: GitHub Pages cannot set response headers, so the mirror runs without them. An end-to-end test asserts that the four security header keys exist. The file contains no authentication, deployment-protection setting or private-route rule. [vercel.json](../../vercel.json#L1-L20) [vercel.json](../../vercel.json#L87-L137) [index.html](../../index.html#L151-L155) [Spec](../../tests/e2e/spa.spec.js#L995-L997) [Spec](../../tests/e2e/index.spec.js#L85-L90)

## GitHub Pages

`.github/workflows/pages.yml` runs on pushes to `main` that touch `index.html`, `assets/**` or `prototypes/**` (or manually): it lints, runs the unit tests, deletes everything `.vercelignore` lists, uploads the tree, deploys, and then smoke-tests the live page: the root URL answers 200, the response comes from GitHub and not Vercel, and the served markup has the expected section ids, the theme button, the modal and navigation, the activity grid and the project cards. Because the app is `index.html` at the repository root and its assets are in `assets/`, the mirror serves the same paths as Vercel with no rewrite. [Pages workflow](../../.github/workflows/pages.yml#L1-L10) [Pages workflow](../../.github/workflows/pages.yml#L21-L67) [Pages workflow](../../.github/workflows/pages.yml#L69-L155)

## Private service: the Caddy pattern

`homelab-configs/me-tailscale-caddy.conf` uses a negated `remote_ip` matcher over the Tailscale ranges, IPv4 `100.64.0.0/10` and IPv6 `fd7a:115c:a1e0::/48`, and answers `403` ("Tailscale required") to everything else before reverse-proxying to a loopback upstream on `127.0.0.1:8900`. The tailnet IPv6 range was added deliberately so IPv6 tailnet clients are not locked out. The site address is a placeholder to replace with the server's real MagicDNS name. [Caddy config](../../homelab-configs/me-tailscale-caddy.conf#L6-L24)

The alternative is to bind the static server to the Tailscale IP only (for example `python3 -m http.server 8900 --bind "$(tailscale ip -4)"`) and proxy to it; then the matcher is optional but the upstream must never listen on `0.0.0.0` or a public interface. Caddy's reverse proxy and automatic HTTPS stay the recommended production path. [Caddy config](../../homelab-configs/me-tailscale-caddy.conf#L26-L34)

The boundary is the network and proxy layer, not page JavaScript or a page-level password; the file lists no page passwords, no client-side auth and no `/me` content in the public build as hard constraints. The matcher classifies source addresses only: it does not implement Tailnet ACL policy or identity-based authorisation. [Caddy config](../../homelab-configs/me-tailscale-caddy.conf#L36-L40) [CONTEXT](../../CONTEXT.md#L55-L68)

## Verification

Check the Caddy configuration actually loaded on the home server, the upstream and its bind address, hostname and TLS, and the Tailnet policy in those systems. A 403 from Caddy is the intended result for a non-Tailnet request. For the public site, check the Vercel domains, branch settings and deployment protection in the dashboard, and sample URLs and response headers on the live site; the repository alone cannot show them. See [Testing and release](../operations/testing-and-release.md).

## Related pages

- [Hybrid deployment model](../architecture/deployment-model.md)
- [Routes and site map](../concepts/routes-and-site-map.md)
- [Runtime services](runtime-services.md)
