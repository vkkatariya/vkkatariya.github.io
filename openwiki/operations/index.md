# Files

- [Performance model](performance-model.md) - Why the single-file portfolio is fast and what keeps it that way - viewport-aware font preloads, cache lifetimes, a Home clock that writes only what changed, a flip board without forced layouts, matchMedia at parse time, batched reads before writes - and what local measurement could and could not reproduce versus PageSpeed.
- [Testing and release](testing-and-release.md) - What the checks cover (HTML lint, node:test unit tests, Playwright e2e including the four guard specs that ratchet CSS, dead surface, routes and font preloads), how CI is wired, and the feature-branch, dev and main release path.
- [Tooling and validation](tooling-and-validation.md) - The npm scripts, HTMLHint, the Playwright dev server and config, which command proves which kind of change, the agent-assist files and the OpenWiki workflow for this no-build static site.
