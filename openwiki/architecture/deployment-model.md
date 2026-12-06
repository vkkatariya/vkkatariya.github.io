---
type: deployment architecture
title: Hybrid deployment model
description: How the public portfolio is served from Vercel and mirrored on GitHub Pages while the private /me section is gated at the network layer on the home server through Tailscale and Caddy, what keeps private files out of public deploys, and what the repository cannot prove about live state.
tags: [deployment, hybrid-hosting, vercel, github-pages, tailscale, caddy, network-security]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-06T20:47:10.280Z
sources:
  - id: openwiki-source-5f219f204b3e870beec929d9
    resource: repo://.github/workflows/pages.yml
  - id: openwiki-source-1de6c256af13f424a3e95cbb
    resource: repo://.vercelignore
  - id: openwiki-source-39c3295efc089133e87a9c80
    resource: repo://CONTEXT.md
  - id: openwiki-source-2708973493eb13b0797ac8af
    resource: repo://homelab-configs/me-tailscale-caddy.conf
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
  - id: openwiki-source-55831e92f29f8b3e9d43f58b
    resource: repo://vercel.json
generated: { by: "claude-code", at: "2026-12-06T20:47:10.280Z" }
---

# Hybrid deployment model

## Three serving paths

| Path | Serves | Deploys how |
|---|---|---|
| Vercel (`vishal-katariya.com`) | the public site: `index.html` and `prototypes/` | automatically on push to `main`; `vercel.json` sets clean URLs, redirects and security headers |
| GitHub Pages (`vkkatariya.github.io`) | a mirror of the same files | `.github/workflows/pages.yml` on push to `main` |
| Home server (athena), Tailscale only | the private `/me` section | not part of any public deploy |

The split is a routing and network boundary, not a proxy: Vercel does not forward requests into the home server. The private boundary is enforced at the homelab edge, not by a login screen or JavaScript. The repository describes this design and ships a Caddy reference snippet; it does not prove that the live services, DNS or access controls match it. [CONTEXT](../../CONTEXT.md#L31-L70) [README](../../README.md#L100-L113)

```mermaid
flowchart LR
  Visitor[Public visitor] --> Vercel[Vercel]
  Visitor --> Pages[GitHub Pages mirror]
  Tailnet[Tailnet client] -->|private hostname| Caddy[Caddy on athena]
  Outside[Non-tailnet client] --> Caddy
  Caddy -->|source outside Tailscale ranges| Deny[403]
  Caddy -->|allowed| Local[Loopback static upstream]
```

## What keeps private files out of public deploys

`vercel.json` uses `outputDirectory: "."`, so Vercel would serve the whole tree. `.vercelignore` is therefore the allow-list's inverse: it lists everything that is not the public site (tasks, tests, CI config, docs, agent files and skills, `openwiki/`, the unused logo set, and the git-ignored private `prototypes/me/`, `.env`, test output). GitHub Pages ignores that file, so the Pages workflow removes the same paths with a `grep '^/' .vercelignore | sed … | xargs rm -rf` step before uploading the artifact; both hosts publish the same set. An end-to-end test checks the exclusion list. [.vercelignore](../../.vercelignore#L1-L27) [Pages workflow](../../.github/workflows/pages.yml#L53-L62) [vercel.json](../../vercel.json#L1-L4)

## Private request gate on athena

`homelab-configs/me-tailscale-caddy.conf` is a Caddy reference snippet. A client whose source address is not in the Tailscale IPv4 CGNAT range `100.64.0.0/10` or the IPv6 ULA range `fd7a:115c:a1e0::/48` gets HTTP `403` from a negated `remote_ip` matcher before the request is proxied; allowed requests go to a static upstream on `127.0.0.1:8900`, which must stay bound to loopback so it is not internet-reachable. The site address in the file is a placeholder with a TODO: it must be athena's real MagicDNS name or a name with a DNS record, because a made-up subdomain does not resolve. [Caddy config](../../homelab-configs/me-tailscale-caddy.conf#L6-L24)

The file's alternative skips the matcher and binds the upstream to the machine's Tailscale IP only, so no listening socket exists on `0.0.0.0` or the public interface; Caddy's reverse proxy and automatic HTTPS remain the recommended production path for a stable hostname and certificate. Its hard constraints: no page-level passwords, no client-side auth checks, no `/me` content in the public build, and athena containers bind to `127.0.0.1` unless they need Tailscale. [Caddy config](../../homelab-configs/me-tailscale-caddy.conf#L26-L40) [CONTEXT](../../CONTEXT.md#L55-L70)

## Public configuration

`vercel.json` sets `framework` to `null`, serves the repository root, enables clean URLs, redirects moved pages (see [Routes and site map](../concepts/routes-and-site-map.md)) and adds response headers: a Content-Security-Policy, `X-Content-Type-Options: nosniff`, a `strict-origin-when-cross-origin` referrer policy and a Permissions-Policy that disables camera, microphone and geolocation. It contains no `/me` route and no proxy rule. Headers are Vercel-only; GitHub Pages cannot set them. See [Hosting and network gating](../integrations/hosting-and-network-gating.md). [vercel.json](../../vercel.json#L1-L5) [vercel.json](../../vercel.json#L72-L94)

## What repository evidence does not establish

The files here are intended architecture and configuration, not live-state monitoring. They do not establish that Caddy is installed or loaded on athena, that the private hostname resolves through the intended Tailnet path, that the upstream runs and is bound as described, that a particular Vercel deployment excluded private material, or how the Tailscale network and access policies are configured. A healthy public homepage says nothing about private gating, and a working Tailnet request does not prove the public deployment is clean. Verify the host, Tailnet, Caddy, Vercel deployment and DNS separately.

## Safe change boundaries

- Keep `/me` content out of the public build; never substitute page-level passwords or client-side checks for the network gate.
- When changing Caddy or the upstream bind address, keep the reject-before-proxy behaviour and avoid a public listening socket.
- When adding a file or folder that is not part of the public site, add it to `.vercelignore` so both hosts drop it.
- Validate the public and private paths separately after a change. See [User-facing application](../workflows/user-facing-application.md) and [Quickstart](../quickstart.md).
