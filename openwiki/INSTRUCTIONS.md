---
type: Repository guide
title: portfolio-website
description: Hybrid portfolio at vishal-katariya.com - public HTML prototype on Vercel, private /me tools on athena behind Tailscale; SvelteKit build planned.
tags: [portfolio, vercel, sveltekit, tailscale, caddy, prototype]
---

# portfolio-website wiki brief

A code wiki for this repository with Mermaid diagrams, a mind map, a tree and mental models. It is for the owner and coding agents. The repo is currently a single-file HTML prototype plus docs and deployment config; the SvelteKit production scaffold is planned, not built. Ground every statement in files of this repo; say "unknown" instead of guessing, and mark planned work as planned.

## Cover

1. Mental model: public edge on Vercel, private and backend-heavy parts on athena over Tailscale; the portfolio links to standalone apps rather than containing them (CONTEXT.md, docs/design-dual-deployment.md).
2. Route map: which routes are public vs private and where each is hosted.
3. The app: index.html served at / (pages, structure, design tokens, the data-page route attribute), the resume pages in prototypes/resume and the vercel.json redirects.
4. Private /me gating: how access is enforced at the network layer (homelab-configs/me-tailscale-caddy.conf), and what is explicitly not allowed.
5. Design system: shared CSS tokens, fonts, visual styles used.
6. Tooling: package.json scripts, Playwright tests and config, .htmlhintrc, Vercel setup.
7. Phase roadmap, conventions and open tasks from tasks/ and AGENTS.md.

## Format

About 7 short pages. Include a Mermaid diagram of the hybrid deployment, a mind map of the site, a directory tree, and tables for routes and tooling. English.

## Never

- No contents of .env.local or .vercel project/org identifiers, tokens or Tailscale auth keys.
- Do not describe private /me content, only how it is gated.
- Skip node_modules, test output, .git and ignored dirs.
