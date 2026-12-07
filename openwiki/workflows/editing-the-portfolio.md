---
type: "Reference"
title: "Editing the portfolio"
openwiki_generated: true
verified:
  - by: openwiki/0.9.0
    at: 2026-12-07T20:22:03.742Z
sources:
  - id: openwiki-source-251ae334dd66fa8a8672a077
    resource: repo://.github/workflows/devlog.yml
  - id: openwiki-source-8037e2358a2c4f9b2c722a11
    resource: repo://AGENTS.md
  - id: openwiki-source-a2371d6362e5db4bc834ad03
    resource: repo://CLAUDE.md
  - id: openwiki-source-f8d10828394c4129061d5b0e
    resource: repo://index.html
  - id: openwiki-source-18b3e09543d9aec927479a89
    resource: repo://prototypes/resume/resume.html
  - id: openwiki-source-83673859e540101063acd6eb
    resource: repo://tests/e2e/css-budget.spec.js
  - id: openwiki-source-b46bc7405033cc37d3dcb36b
    resource: repo://tests/e2e/dead-surface.spec.js
  - id: openwiki-source-80d6d699484169983177c202
    resource: repo://tests/e2e/route-attribute.spec.js
  - id: openwiki-source-b3f11f7e818953f422d7bab5
    resource: repo://tests/unit/_loader.mjs
  - id: openwiki-source-55831e92f29f8b3e9d43f58b
    resource: repo://vercel.json
generated: { by: "claude-code", at: "2026-12-07T20:22:03.742Z" }
---


# Editing the portfolio

## Read first, then identify the artifact

Before meaningful work an agent reads `CONTEXT.md`, the latest entries of `tasks/DEVLOG.md`, `tasks/todo.md` and `tasks/lessons.md`, and states what it understood. A session ends with a new DEVLOG entry at the top of `tasks/DEVLOG.md`; a pull request without one fails the DEVLOG check. [CLAUDE](../../CLAUDE.md#L7-L14) [DEVLOG check](../../.github/workflows/devlog.yml#L1-L28)

Decide which artifact a change belongs to:

| Change | File |
|---|---|
| Any section, widget, style or behaviour of the site | `index.html` (the file that ships, served at `/`) |
| Logos, favicons, the CV and the self-hosted fonts | `assets/` (a file nothing references fails the dead-surface spec) |
| The resume | `prototypes/resume/resume.html` or `resume-dark.html` (two standalone A4 pages) |
| A moved or renamed URL | `vercel.json` redirects |
| Something that must not be published | `.vercelignore` (and keep it out of git if private) |

Background is in [Application and runtime](../architecture/application-and-runtime.md) and [Visual design system](../concepts/design-system.md).

## Where logic belongs inside the app

The page-independent behaviour lives in small factory modules in the `glass-restore`, `sfx-js` and `vk-core` scripts; the main script only wires them to the DOM. Put new logic that does not need the page into `vk-core` as a factory with injected dependencies (storage, synth, random source), expose it on `VKCore`, and add a `tests/unit/*.test.mjs` file beside the others. Anything persistent goes through the Preference Store; theme and glass changes go through Appearance; page changes go through `showPage` (the navigation module), never by toggling classes by hand, and CSS that depends on the active page reads `data-page` on `<html>`. See [Core modules](../architecture/core-modules.md). [index.html](../../index.html#L5981-L5982) [index.html](../../index.html#L6338-L6390) [index.html](../../index.html#L7711-L7713)

## Rules that prevent known mistakes

These come from `tasks/lessons.md` and are summarised in `CLAUDE.md`:

- Before changing a CSS property, grep for duplicate selectors at the same specificity; the later rule wins.
- Map the real layout with a `getBoundingClientRect()` sweep before touching the widget grid, and prefer HTML auto-placement over explicit grid lines.
- Do not add hover to layout-only wrappers.
- Never place `position: fixed` elements inside a transformed element, and re-observe `IntersectionObserver` targets after `showPage()` makes a page visible.
- For any element you fix, grep the whole file for every script that writes to its id; the last one to run wins.
- Add no external dependencies without asking, and never expose `/me` content on a public host.
- Browser overrides in the Playwright config belong under `launchOptions`, not directly under `use`.
- Keep the stylesheet lean: a rule scoped to a page names classes that page has, an `!important` needs a reason (an inline style or an SVG attribute), and the guard specs below fail on dead CSS, a growing `!important` or blur count, and an active-page selector that uses `:has(#pg-...)`.

[CLAUDE](../../CLAUDE.md#L324-L349) [Lessons](../../tasks/lessons.md#L8-L20) [CSS budget spec](../../tests/e2e/css-budget.spec.js#L22-L59) [Dead-surface spec](../../tests/e2e/dead-surface.spec.js#L18-L57)

## Change workflow

1. Branch off `dev` as `feat/<name>`, `fix/<name>`, `docs/<name>`, `chore/<name>`, `perf/<name>`, `style/<name>` or `refactor/<name>`; never name a branch after an agent or tool.
2. Make the smallest change that does the job; trace the visible route first (page, hash, redirect, nav link, shared ids).
3. Run `npm run lint:html`, `npm run test:unit` and the relevant Playwright specs, then the full `npm test` before pushing; after a small isolated edit a targeted spec is enough. Check both themes, narrow and wide viewports, keyboard focus and reduced motion.
4. Commit as `<type>(<scope>): <description>` with no AI attribution lines; confirm the branch and review `git diff --staged` first.
5. Add the DEVLOG entry, open a pull request into `dev`, and release through `dev` to `main`. See [Testing and release](../operations/testing-and-release.md).

[CLAUDE](../../CLAUDE.md#L128-L193) [AGENTS](../../AGENTS.md#L156-L180)

## Redirects and removed pages

There is no entry splash any more: `/` is the app. When a document or asset moves, `vercel.json` keeps the old URL working: the old `/prototypes/portfolio-combined(.html)` and `/prototypes/assets/*` URLs redirect permanently to `/` and `/assets/*`, and 13 non-permanent redirects send the old portfolio prototype names to the app (or a hash section) and the retired `resume-v1`, `-v2` and `-v3` (and dark) URLs to the two surviving resume pages. Update the mapping so the old URL lands on the intended page and test the redirect target including any hash; GitHub Pages does not read `vercel.json`. Because deleted assets answer 404 behind the assets redirect, remove a public asset only when nothing outside links to it. [vercel.json](../../vercel.json#L5-L86) [README](../../README.md#L8-L10)

## Running it locally

Serve with `npx http-server . -p 8080 -c-1` and open `http://localhost:8080/`. Any static server works, but serve over HTTP rather than opening the file: the app links its assets by relative path and the resume pages by absolute `/assets/...`, which only resolve from the site root. See [Tooling and validation](../operations/tooling-and-validation.md). [README](../../README.md#L12-L26)
