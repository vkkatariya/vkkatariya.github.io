# Vishal Katariya: portfolio

![CI](https://github.com/vkkatariya/vkkatariya.github.io/actions/workflows/ci.yml/badge.svg)

The personal site of **Vishal Katariya**, a computer science student at Hochschule Darmstadt (h_da).
Live at **[vishal-katariya.com](https://vishal-katariya.com)**, mirrored on GitHub Pages at `vkkatariya.github.io`.

It is a hand-built **single-file app**: no framework, no bundler, no build step. The file you edit
(`index.html`) is the file that ships. Real projects (a homelab dashboard, a finance
tracker) run on their own private hosts and are described here, not embedded.

## Quick start

Node 20 or newer.

```bash
npm ci                          # Playwright, htmlhint, http-server
npx http-server . -p 8080 -c-1  # then open http://localhost:8080/
npm run lint:html               # htmlhint over the HTML files
npm run test:unit               # node:test, no browser
npx playwright install chromium # once, for the e2e suite
npm test                        # Playwright e2e (starts its own server on 127.0.0.1:3000)
```

Any static server works (`python3 -m http.server` too). Serve over HTTP rather than opening the file: the app links its
assets by relative path and the resume pages by absolute `/assets/...`, which only resolve from the site root.

## What's on the site

One page, five sections, switched in place (`showPage(id)`). Clicking a section link updates the URL hash, so Back, Forward and reload follow it; jumps that scroll to an item (search results, the dice, "view all") keep the current URL.

| Section | What it is |
|---|---|
| **Home** | A widget dashboard: flip board and clock, identity, a decorative activity grid, a Blocks game, Pong, a pair of eyes that follow the pointer, a project dice, a "try the glass" control, a career timeline and an index of all projects. Every widget is playable or live; games pause when you leave the page or start another game. |
| **Projects** | Eight case studies with architecture diagrams, key numbers and skill bars. |
| **Roadmap** | A CS learning roadmap: 11 core topics (a modal each), timeline, resources and career paths. Ticking a topic saves your progress. |
| **About** | Bio, education, skills, languages, interests, contact, CV download. |
| **Me** | A static card for a private section. The real content is served only from a home server over Tailscale (see below). |

Also:

- **Site search** (`Ctrl/⌘ K` or `/`): ranked, typo-tolerant search over pages, projects, topics, career paths and timeline entries. The private `/me` page is never indexed (a test enforces it).
- **Dark and light themes**, remembered across visits.
- **The glass control**: turn the glass look off, change its strength (light, medium, strong) or the backdrop (glow, shapes, plain). It switches itself off where the browser can't draw it or asks for reduced transparency.
- **Game sounds**: 8-bit sounds synthesised in the browser (no audio files). Off until you press the sound button; the choice is remembered.
- **Intro**: a short overlay inside the app (logo, wordmark, golden progress hairline), shown once per browser tab and skipped by a tap or any key, by reduced-motion visitors after a moment, and by automation. `/#intro` plays it again, `/#stay` keeps it up. The app is already loaded and routed underneath, so `/#projects` lands on Projects when it fades.
- **Resume**: a one-page A4 resume with a print stylesheet at `prototypes/resume/resume.html` (dark variant beside it); the PDF is `assets/cv.pdf`.
- **Responsive and accessible**: checked from 320 px to 1920 px in both themes, visible focus rings, `prefers-reduced-motion` and `prefers-reduced-transparency` respected, modals inert while closed and focus-trapped while open.
- **Light on dependencies**: inline SVG icons (no icon CDN); the fonts are self-hosted (133KB, size-matched fallbacks), so the only third-party requests are Vercel Analytics and Speed Insights (served from the site's own origin by Vercel).

## How it is built

`index.html` holds the markup, the styles and a handful of inline scripts, in this order:

| Script | Owns |
|---|---|
| `glass-restore` (head) | The **Preference Store** (everything the app saves in `localStorage`, safe when storage is blocked or corrupt; only the intro overlay reads its own visit flag directly) and **Appearance**, the one writer of theme and glass onto `<html>` and the `theme-color` metas. |
| `sfx-js` (head) | The **WebAudio adapter**: the sound voices. It makes noise only when asked. |
| `vk-core` | The pure modules, no DOM needed: the **Catalog** (pages, projects), the **Roadmap** (topics, career paths, progress over the Preference Store), **SearchEngine**, **ProjectDice**, the **route coordinator** (navigate-then-act, route subscribers) and **overlay stack** (modals, scroll lock, focus return), the **Blocks** and **Pong** state machines, **GridAlternation** and the **Sound board** (on/off, throttle, hidden-page gating, the sound vocabulary). |
| `sound-ui` | The sound button, wired to the Sound board. |
| main script | The page wiring: renders, route effects, search UI, topic modal, charts. |
| `glass-controls`, `pz-js`, `lg-js` | The glass widget, the playful home widgets and the background pills' scroll glide. |

The pure modules are loaded by the unit tests straight out of the HTML file (`tests/unit/_loader.mjs`), so the
tests exercise exactly what ships. Seams that more than one thing plugs into are explicit: the sound engine
(`{ ready, unlock, play }`, WebAudio in the browser, a recording synth in tests), the Preference Store
(Appearance and Roadmap progress take one in) and the settle step after a route change.

Terms are defined in [`GLOSSARY.md`](GLOSSARY.md); background and decisions are in [`CONTEXT.md`](CONTEXT.md).

## Design system

| Layer | Used for | Technique |
|---|---|---|
| Light glassmorphism | The navbar pill and every outer card | One recipe at the end of the stylesheet: translucent fill, `backdrop-filter: blur() saturate()`, an inset hairline, a soft glow behind (`#gl-bg`) |
| The logo look | Home | Steel blue and champagne taken from the V/K logo: tiles, pills, buttons, the name, the toys |
| NeoPOP | Calls to action and project cards | An offset 3D shadow in plain CSS |
| NothingOS | Labels and data widgets | Mono labels, dot markers, uppercase tracking |

**Colour**: a neutral graphite base (`#1B1C1D` dark) with **one accent per page** (Home steel blue, Projects lime,
About orange, Roadmap grey). Inside a page every hue token is remapped to that page's colour, and each has a
darker light-theme variant so text keeps WCAG AA contrast.

**Type** (self-hosted in `assets/fonts/`, latin subsets, SIL Open Font License): Space Grotesk for display and nav, Outfit for body text, JetBrains Mono for labels, DM Mono
for numbers and data, Syne for large titles, Cormorant Garamond italic for the `V` and `K` initials only.

## Tests

| Suite | Run with | What it covers |
|---|---|---|
| Unit | `npm run test:unit` | Preference Store, Appearance, Roadmap, routing and overlays, search and dice, the games, grid alternation, the Sound board |
| E2E | `npm test` | Navigation and history, search, modals, every Home widget, theme and glass, sound, layout at five widths, colour contrast, security headers and deploy exclusions |

E2E specs share one support module, `tests/e2e/support.js` (visit, change page, pre-set the theme, block storage,
wait for a page to settle, resolve a CSS colour), so a spec states only what it is checking.

CI (`.github/workflows/ci.yml`) runs the lint, the unit tests and the e2e suite on pushes to `main` and `dev` and on
pull requests to `main` and `dev`.

## Hosting and deploys

| Where | What | How it deploys |
|---|---|---|
| **Vercel** (`vishal-katariya.com`) | The public site (clean URLs, no framework, security headers and redirects in `vercel.json`) | Automatically on push to `main` |
| **GitHub Pages** (`vkkatariya.github.io`) | A mirror of the same files | `pages.yml` on push to `main`: lint, unit tests, deploy, smoke test. It removes everything `.vercelignore` lists, so both hosts publish the same set. |
| **Home server** (Tailscale only) | The private `/me` section | Not part of the public deploy |

### Keeping `/me` private

`/me` content is never published on Vercel or GitHub Pages; access is controlled at the network layer, not in the page.
Use a Caddy `remote_ip` matcher that returns `403` outside the Tailscale ranges (`homelab-configs/me-tailscale-caddy.conf`),
or bind the static server to the Tailscale IP only. Page-level passwords, client-side auth and `/me` content on a
public host are not allowed. The `#pg-me` card in the app only points at that gate.

## Repo layout

```
.
├── index.html                   the app: all five sections and the intro, CSS and JS in one file
├── assets/                      logos, favicons, og-image, cv.pdf
├── prototypes/
│   └── resume/                  A4 resume and its dark variant
├── tests/
│   ├── unit/                    node:test, loads the pure modules from the HTML
│   └── e2e/                     Playwright specs and support.js
├── homelab-configs/             Caddy config for the Tailscale-gated /me
├── .github/workflows/           ci.yml, pages.yml, devlog.yml, openwiki-update.yml
├── vercel.json, .vercelignore   headers, redirects, what never ships
├── tasks/                       todo.md, DEVLOG.md, lessons.md
├── docs/                        deployment design notes
├── openwiki/                    generated repo index for agents (do not hand-edit)
├── AGENTS.md, CLAUDE.md         working agreements for coding agents
├── CONTEXT.md, GLOSSARY.md      stack, decisions and domain terms
└── playwright.config.js
```

## Contributing

Work on a `feat/*`, `fix/*` or `docs/*` branch, open a pull request into `dev`; `dev` is released to `main` through a
pull request, and `main` is what deploys. Commits follow `<type>(<scope>): <description>`. Add no external
dependencies without asking first. Run `npm run lint:html`, `npm run test:unit` and `npm test` before pushing.

Coding agents should read `AGENTS.md`, `CONTEXT.md`, the latest entries of `tasks/DEVLOG.md` and `tasks/todo.md`
first, and finish each session with a `tasks/DEVLOG.md` entry.

## Status

The single-file app is the live site. A SvelteKit rewrite (shared design tokens, typed content, a serverless contact
form) is planned but not started. Open work is tracked in `tasks/todo.md`; session history is in `tasks/DEVLOG.md`.
