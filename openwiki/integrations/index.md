# Files

- [Hosting and network gating](hosting-and-network-gating.md) - The hosting platforms behind the site (Vercel and GitHub Pages), what the checked-in Vercel configuration enforces through response headers and redirects, how the private /me section is gated by a Caddy source-address check, and how to verify each piece.
- [Runtime services and external dependencies](runtime-services.md) - What the page contacts or links at run time (Google Fonts, Vercel analytics scripts, outbound links), what it does not (no API calls, no backend, no secrets), and which services only act at build and release time (CI, the manual OpenWiki workflow).
