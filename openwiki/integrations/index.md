# Files

- [Hosting and network gating](hosting-and-network-gating.md) - What Vercel and GitHub Pages each serve, the security and cache headers in vercel.json, and how private /me access is enforced at the network layer rather than in the page.
- [Runtime services and external dependencies](runtime-services.md) - What the page loads or calls at runtime (two same-origin Vercel scripts, self-hosted fonts, inline icons, synthesised sound), what breaks if each is blocked, how the CSP lines up, and which services only touch the repository.
