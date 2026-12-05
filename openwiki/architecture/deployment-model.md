---
type: deployment architecture
title: Hybrid deployment model
description: Describes the boundary between the publicly hosted portfolio and the privately network-gated `/me` access path through athena, Tailscale, and Caddy. Distinguishes repository configuration and reference design from deployment facts that this repository cannot verify.
tags: [deployment, hybrid-hosting, tailscale, caddy, network-security]
verified:
  - by: openwiki/0.9.0
    at: 2026-11-12T14:54:45.447Z
sources:
  - id: openwiki-source-39c3295efc089133e87a9c80
    resource: repo://CONTEXT.md
  - id: openwiki-source-2708973493eb13b0797ac8af
    resource: repo://homelab-configs/me-tailscale-caddy.conf
  - id: openwiki-source-55831e92f29f8b3e9d43f58b
    resource: repo://vercel.json
generated: { by: "openwiki/0.9.0", at: "2026-11-12T14:54:45.447Z" }
---

# Hybrid deployment model

## Two separate access paths

The intended architecture separates the public portfolio from private `/me` services. Vercel serves public portfolio routes; private routes are served from athena and are reachable through the Tailnet path. The private boundary is enforced at the homelab edge, not by a login interface or JavaScript in the page. The repository describes this as a design and includes a Caddy reference configuration; it does not independently prove that the live services, DNS, or access controls currently match that design.

```mermaid
flowchart LR
  Visitor[Public visitor] -->|public portfolio routes| Vercel[Vercel public site]
  Tailnet[Tailnet client] -->|private hostname /me path| Caddy[Caddy on athena]
  Outside[Non-Tailnet client] -->|request| Caddy
  Caddy -->|source outside allowed range| Deny[403]
  Caddy -->|allowed request| Local[Loopback-bound static upstream]
```

The split is a routing and network boundary, not a claim that Vercel proxies requests into athena. A public-site request and a private-host request use different serving paths. The architecture context explicitly says `/me` content must not be deployed to the public Vercel site; the reference configuration similarly requires private content to remain outside the public build.

## Private request gate on athena

`homelab-configs/me-tailscale-caddy.conf` is a Caddy reference snippet intended for deployment on athena. Its recommended flow is:

1. A client requests the private hostname.
2. Caddy checks the connection's remote IP against the Tailscale IPv4 CGNAT range `100.64.0.0/10` using a negated `remote_ip` matcher.
3. A client outside that range receives HTTP `403` before proxying.
4. A matching request is reverse-proxied to `localhost:8900`, which the comments specify should be bound to loopback so the upstream is not directly internet-reachable.

This is network gating: the access decision precedes the static upstream and is not an application-level password or client-side authentication check. The configuration offers an alternative: bind the upstream server only to the machine's Tailscale IP and omit the Caddy matcher. In that alternative, the service must not listen on `0.0.0.0` or a public interface. The file recommends retaining Caddy reverse-proxy and automatic HTTPS for a stable hostname and TLS path.

The document describes a static prototype/private app as possible upstream content but does not establish which content is currently deployed there. This page intentionally makes no claim about the contents of `/me`.

## Public routes and repository configuration

`CONTEXT.md` assigns the public portfolio routes (`/`, `/projects`, `/roadmap`, `/about`) to Vercel and private `/me` routes to athena. The public routes are intended to remain public; the private services are outside the public hosting path. For broader route taxonomy, see [Routes and site map](../concepts/routes-and-site-map.md) and [Hosting and network gating](../integrations/hosting-and-network-gating.md).

The checked-in [`vercel.json`](../../vercel.json) sets `framework` to `null`, uses `.` as the output directory, enables clean URLs, and defines redirects for older `/prototypes/...` paths. It contains no `/me` route or private-host proxy rule. That is consistent with the stated separation, but a configuration file alone cannot demonstrate what files were included in a particular deployed artifact or what routes are active in the Vercel dashboard.

## What repository evidence does not establish

Treat the files here as intended architecture and configuration, not live-state monitoring. They do not establish that:

- Caddy is installed, loaded with this snippet, or currently running on athena;
- the private hostname resolves to athena through the intended Tailnet path, or that external DNS/firewall rules prevent other paths;
- the upstream service is running, bound only to loopback/Tailscale, or serving a particular application;
- Vercel's current deployment artifact excludes private material, or its dashboard, domains, and routing match checked-in expectations;
- the Tailscale network, device posture, identity policies, or access-control rules are configured as expected.

Operational verification therefore requires checking the relevant host, Tailnet, Caddy, Vercel deployment, and DNS configuration directly. A successful response from the public homepage says nothing about private-host gating; likewise, a working Tailnet request does not prove that private material is absent from the public deployment.

## Safe change boundaries

- Keep private `/me` content out of public Vercel output; do not substitute page-level passwords or client-side checks for the network gate.
- When changing Caddy or the upstream bind address, preserve the reject-before-proxy boundary and ensure there is no unintended public listening socket.
- Validate public and private paths separately after changes. For route concepts and user-facing flows, see [User-facing application](../workflows/user-facing-application.md); for getting started, see [Quickstart](../quickstart.md).
- Treat the Caddy file as a reference until its installation and live behavior have been verified on athena.
