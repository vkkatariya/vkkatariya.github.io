---
type: infrastructure boundary
title: Hosting and network gating
description: Documents the checked-in Vercel static-site configuration and the documented Caddy/Tailscale pattern for keeping private services off the public deployment. It distinguishes repository configuration and recommendations from infrastructure state not established by these files.
tags: [hosting, deployment, vercel, caddy, tailscale, security]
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
  - id: openwiki-source-55831e92f29f8b3e9d43f58b
    resource: repo://vercel.json
generated: { by: "openwiki/0.9.0", at: "2026-11-12T14:54:45.447Z" }
---

# Hosting and network gating

## Boundary at a glance

The repository describes two different trust zones: the public static portfolio is delivered through Vercel, while private `/me` material is intended to be served separately from athena behind Tailscale. The Caddy file is explicitly a reference configuration to place on athena; its presence in this repository does not prove that Caddy, the upstream service, DNS, or Tailnet policy is deployed or operating.

```mermaid
flowchart LR
    Public["Public visitor"] --> Vercel["Vercel static site"]
    Vercel --> PublicPages["Public portfolio pages"]
    Tailnet["Tailnet client"] --> Caddy["Caddy on athena"]
    Outside["Non-Tailnet client"] --> Caddy
    Caddy -->|"403 when source is outside range"| Denied["Denied"]
    Caddy -->|"allowed request"| Service["Loopback upstream on port 8900"]
    Service --> Private["Private service content"]
```

*The intended separation between public Vercel delivery and the proposed Tailscale-gated athena service.*

## Vercel: configuration actually checked in

[`vercel.json`](../../vercel.json) configures a static deployment with `framework: null`, `outputDirectory: "."`, and `cleanUrls: true`. Its redirect list maps legacy prototype paths to current prototype URLs or SPA hash routes. It contains no deployment-authentication policy, private-route gate, or routing rule that sends `/me` to athena. Therefore this file alone does not establish how the Vercel project is linked, which branch is production, which domains are attached, or whether any deployment is currently active.

The repository's deployment design document discusses branch-based production and preview behavior and prior observations about rewrites, but those descriptions include time-sensitive operational notes and proposed plans. Treat dashboard state, DNS, deployment protection, and live response behavior as external facts requiring separate verification; do not infer them from `vercel.json`.

## Private service: documented Caddy/Tailscale pattern

[`homelab-configs/me-tailscale-caddy.conf`](../../homelab-configs/me-tailscale-caddy.conf) is labeled a reference snippet for Caddy on athena. The example site uses a `remote_ip` matcher to classify source addresses outside `100.64.0.0/10`, responds with HTTP 403 to those requests, and reverse-proxies the remaining requests to `localhost:8900`. The example relies on the premise that the upstream is bound to loopback, so clients cannot bypass the proxy by reaching a publicly listening service directly.

The same file describes an alternative: bind the static server only to the Tailscale IP, illustrated with `python3 -m http.server 8900 --bind "$(tailscale ip -4)"`, and proxy to that address. In that variant the Caddy source-IP matcher is not required, but the upstream must not listen on `0.0.0.0` or a public interface. The snippet recommends Caddy's reverse-proxy and automatic HTTPS path for a stable hostname and TLS certificate. These are configuration guidance, not evidence that either option has been installed.

The security boundary is at the network/reverse-proxy layer, not in page JavaScript or a page-level password. Keep private `/me` content out of the public Vercel artifact; do not treat a hidden link, client-side check, or static page as access control. The `remote_ip` example specifically demonstrates an IPv4 range check; this repository excerpt does not specify broader identity authorization, IPv6 handling, firewall rules, or Tailnet ACL configuration.

## Operations and verification

Before relying on the private-access design, verify the actual Caddy configuration on athena, the running upstream and its bind address, the hostname/TLS setup, and Tailnet/network policy in their respective operational systems. A 403 from Caddy is the intended outcome for a request classified outside the configured range; a proxy failure can also arise if the local upstream is absent or unreachable. Neither outcome can be tested from the checked-in reference file alone.

For the public site, inspect `vercel.json` for repository-level static output and redirect behavior, then verify current domains, branch settings, deployment protection, and representative URLs in Vercel. The file's redirects concern prototype URLs; they do not implement private access controls.

## Related pages

- [Deployment model](../architecture/deployment-model.md)
- [Routes and site map](../concepts/routes-and-site-map.md)
- [Tooling and validation](../operations/tooling-and-validation.md)
