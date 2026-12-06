# Files

- [Application prototype and runtime](application-and-runtime.md) - How the portfolio runs as one self-contained HTML file with ordered inline scripts, a route coordinator that switches sections in place, an intro splash in front of it, and a clear boundary to the planned SvelteKit rewrite.
- [Core modules (vk-core)](core-modules.md)
- [Hybrid deployment model](deployment-model.md) - How the public portfolio is served from Vercel and mirrored on GitHub Pages while the private /me section is gated at the network layer on the home server through Tailscale and Caddy, what keeps private files out of public deploys, and what the repository cannot prove about live state.
