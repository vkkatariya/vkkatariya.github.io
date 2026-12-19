---
type: architecture
title: Hybrid deployment model
description: The public site is static files on Vercel with a GitHub Pages mirror; private /me content lives on a home server behind a network gate. How the three paths split, how .vercelignore keeps private files out, and the release path from dev to main to both hosts.
tags: [deployment, vercel, github-pages, tailscale, caddy, release, vercelignore]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-19T18:36:07.811Z
sources:
  - id: openwiki-source-164e2da859b5277df81c7d94
    resource: repo://.github/workflows/ci.yml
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
generated: { by: "claude-code", at: "2026-12-19T18:36:07.811Z" }
---

# Hybrid deployment model

**Mental model:** a public edge and a private backend that never meet. The public site is plain static files, served twice (Vercel and a GitHub Pages mirror). Anything private lives on the home server (athena) and is reached over Tailscale; the portfolio links to it and never proxies it. The boundary is the network, not a login screen or JavaScript. [CONTEXT](../../CONTEXT.md#L31-L70) [README](../../README.md#L99-L113)

```mermaid
flowchart LR
    subgraph repo["GitHub repo"]
        F["feat/fix branches"] -->|PR + CI| D["dev"]
        D -->|release PR + CI| M["main"]
    end
    M -->|auto deploy| V["Vercel - vishal-katariya.com"]
    M -->|"pages.yml: lint, unit, deploy, smoke test"| G["GitHub Pages mirror"]
    P["public visitor"] --> V
    P --> G
    T["tailnet client"] --> C["Caddy on the home server"]
    X["any other client"] --> C
    C -->|"source outside Tailscale ranges"| N["403"]
    C -->|allowed| U["loopback static upstream"]
    V -. "links to /me, never proxies" .-> C
```

## Three serving paths

| Path | Serves | Deploys how |
|---|---|---|
| Vercel (`vishal-katariya.com`; which host is canonical is a Vercel domain setting recorded in `tasks/todo.md`, not in `vercel.json`) | `index.html` at `/`, `assets/`, `prototypes/resume/` | automatically on push to `main`; `vercel.json` adds clean URLs, redirects, security and cache headers |
| GitHub Pages (`vkkatariya.github.io`) | the same files, with no rewrite or header support | `.github/workflows/pages.yml` on pushes to `main` that touch `index.html`, `assets/**` or `prototypes/**`: validate, deploy, smoke test |
| Home server (athena), Tailscale only | the private `/me` section | not part of any public deploy |

The repository describes this design and ships a Caddy reference snippet; it cannot prove the live services, DNS or access controls match it. [Pages workflow](../../.github/workflows/pages.yml#L1-L12) [vercel.json](../../vercel.json#L1-L4)

## What keeps private files out of the public deploys

`vercel.json` sets `outputDirectory: "."`, so Vercel would serve the whole tree. `.vercelignore` is the inverse allow-list: it names everything that is not the public site (tasks, tests, CI config, docs, agent files, `openwiki/`, the logo source set `assets/new-logos`, the private `prototypes/me`, `.env`, test output, `node_modules` and `.vercel`). GitHub Pages ignores that file, so the Pages workflow deletes the same paths (`grep '^/' .vercelignore | sed … | xargs rm -rf`) before uploading, and both hosts publish the same set. When you add a file that is not part of the public site, add it to `.vercelignore`. [.vercelignore](../../.vercelignore#L1-L30) [Pages workflow](../../.github/workflows/pages.yml#L57-L58)

## Release path

Work goes through `feat/*`, `fix/*` and similar branches into `dev`, then from `dev` into `main` by pull request; `main` deploys. CI runs lint, unit and end-to-end checks on pushes and pull requests for both long-lived branches, and the Pages workflow repeats lint and unit before it deploys, then smoke-tests the mirror: HTTP 200, served by GitHub (not Vercel), the page sections, the widgets and the analytics scripts are present in the served HTML. [CI workflow](../../.github/workflows/ci.yml#L1-L63) [Pages workflow](../../.github/workflows/pages.yml#L22-L39) [Pages workflow](../../.github/workflows/pages.yml#L69-L155) [README](../../README.md#L136-L143)

## The private gate

`homelab-configs/me-tailscale-caddy.conf` is a Caddy reference snippet: a request whose source address is outside the Tailscale ranges (IPv4 CGNAT `100.64.0.0/10`, IPv6 ULA `fd7a:115c:a1e0::/48`) gets `403` before anything is proxied; allowed requests reach a static upstream bound to loopback. Its alternative binds the upstream to the Tailscale IP only so no public socket exists. The site address in the file is a placeholder: it has to be the real private hostname. Hard rules: no page-level passwords, no client-side auth, no `/me` content in the public build. Details and the request sequence are in [Hosting and network gating](../integrations/hosting-and-network-gating.md). [Caddy config](../../homelab-configs/me-tailscale-caddy.conf#L6-L40) [CONTEXT](../../CONTEXT.md#L55-L70)

## What the repository does not establish

It does not show that Caddy is installed on the home server, that the private name resolves, that the upstream runs and is bound as described, or how Tailscale access policy is set. A healthy public homepage says nothing about private gating, and a working private request does not prove a public deploy is clean: verify each path on its own. See [Mental models](../concepts/mental-models.md) and [Testing and release](../operations/testing-and-release.md).
