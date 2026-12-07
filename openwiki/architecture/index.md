# Files

- [Application and runtime](application-and-runtime.md) - How the portfolio runs as one self-contained index.html served at /, with ordered inline scripts, a navigation module that switches sections in place and writes the active page on the root element, and a clear boundary to the planned SvelteKit rewrite.
- [Core modules (vk-core)](core-modules.md) - The page-independent modules inside index.html (Preference Store, Appearance, Catalog, Search session, Navigation, Overlay manager, Widget host, games, Roadmap progress, Sound board) and how unit tests load the shipped scripts.
- [Hybrid deployment model](deployment-model.md) - What is deployed where (Vercel, a GitHub Pages mirror, a private /me on a home server), how vercel.json and .vercelignore shape the public deploy, and what the repository does not prove about live infrastructure.
