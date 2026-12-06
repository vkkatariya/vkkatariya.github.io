---
type: workflow
title: Editing the portfolio
description: How to change the single-file app, the intro splash, the resume pages and the redirects safely - what to read first, where logic belongs, the rules that prevent past mistakes, which checks to run, and the branch, commit and DEVLOG conventions.
tags: [workflow, editing, conventions, testing, git-workflow]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-06T20:47:10.280Z
sources:
  - id: openwiki-source-251ae334dd66fa8a8672a077
    resource: repo://.github/workflows/devlog.yml
  - id: openwiki-source-8037e2358a2c4f9b2c722a11
    resource: repo://AGENTS.md
  - id: openwiki-source-a2371d6362e5db4bc834ad03
    resource: repo://CLAUDE.md
  - id: openwiki-source-f8d10828394c4129061d5b0e
    resource: repo://index.html
  - id: openwiki-source-c00d0aeb417e6e95db7cab19
    resource: repo://prototypes/portfolio-combined.html
  - id: openwiki-source-18b3e09543d9aec927479a89
    resource: repo://prototypes/resume/resume.html
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
  - id: openwiki-source-b3f11f7e818953f422d7bab5
    resource: repo://tests/unit/_loader.mjs
  - id: openwiki-source-55831e92f29f8b3e9d43f58b
    resource: repo://vercel.json
generated: { by: "claude-code", at: "2026-12-06T20:47:10.280Z" }
---

# Editing the portfolio

## Read first, then identify the artifact

Before meaningful work an agent reads `CONTEXT.md`, the latest entries of `tasks/DEVLOG.md`, `tasks/todo.md` and `tasks/lessons.md`, and states what it understood. A session ends with a new DEVLOG entry at the top of `tasks/DEVLOG.md`; a pull request without one fails the DEVLOG check. [CLAUDE](../../CLAUDE.md#L7-L14) [DEVLOG check](../../.github/workflows/devlog.yml#L1-L28)

Decide which artifact a change belongs to:

| Change | File |
|---|---|
| Any section, widget, style or behaviour of the site | `prototypes/portfolio-combined.html` (the file that ships) |
| The intro animation and hash forwarding | `index.html` |
| The resume | `prototypes/resume/resume.html` or `resume-dark.html` (two standalone A4 pages) |
| A moved or renamed URL | `vercel.json` redirects |
| Something that must not be published | `.vercelignore` (and keep it out of git if private) |

Background is in [Application and runtime](../architecture/application-and-runtime.md) and [Visual design system](../concepts/design-system.md).

## Where logic belongs inside the app

The page-independent behaviour lives in small factory modules in the `glass-restore`, `sfx-js` and `vk-core` scripts; the main script only wires them to the DOM. Put new logic that does not need the page into `vk-core` as a factory with injected dependencies (storage, synth, random source), expose it on `VKCore`, and add a `tests/unit/*.test.mjs` file beside the others. Anything persistent goes through the Preference Store; theme and glass changes go through Appearance; page changes go through `showPage` (the route coordinator), never by toggling classes by hand. See [Core modules](../architecture/core-modules.md). [Portfolio HTML](../../prototypes/portfolio-combined.html#L6242-L6248) [Portfolio HTML](../../prototypes/portfolio-combined.html#L7700-L7702)

## Rules that prevent known mistakes

These come from `tasks/lessons.md` and are summarised in `CLAUDE.md`:

- Before changing a CSS property, grep for duplicate selectors at the same specificity; the later rule wins.
- Map the real layout with a `getBoundingClientRect()` sweep before touching the widget grid, and prefer HTML auto-placement over explicit grid lines.
- Do not add hover to layout-only wrappers.
- Never place `position: fixed` elements inside a transformed element, and re-observe `IntersectionObserver` targets after `showPage()` makes a page visible.
- For any element you fix, grep the whole file for every script that writes to its id; the last one to run wins.
- Add no external dependencies without asking, and never expose `/me` content on a public host.
- Browser overrides in the Playwright config belong under `launchOptions`, not directly under `use`.

[CLAUDE](../../CLAUDE.md#L324-L349) [Lessons](../../tasks/lessons.md#L8-L20)

## Change workflow

1. Branch off `dev` as `feat/<name>`, `fix/<name>`, `docs/<name>`, `chore/<name>`, `perf/<name>`, `style/<name>` or `refactor/<name>`; never name a branch after an agent or tool.
2. Make the smallest change that does the job; trace the visible route first (page, hash, redirect, nav link, shared ids).
3. Run `npm run lint:html`, `npm run test:unit` and the relevant Playwright specs, then the full `npm test` before pushing; after a small isolated edit a targeted spec is enough. Check both themes, narrow and wide viewports, keyboard focus and reduced motion.
4. Commit as `<type>(<scope>): <description>` with no AI attribution lines; confirm the branch and review `git diff --staged` first.
5. Add the DEVLOG entry, open a pull request into `dev`, and release through `dev` to `main`. See [Testing and release](../operations/testing-and-release.md).

[CLAUDE](../../CLAUDE.md#L128-L193) [AGENTS](../../AGENTS.md#L118-L125)

## Intro splash and redirects

The splash forwards only the five section hashes (`home`, `projects`, `roadmap`, `about`, `me`), keeps `/#stay` as a preview that does not redirect, skips the intro for a repeat visit in the same tab, honours reduced motion, and has a `<noscript>` fallback; keep those paths intact when editing it. It repeats a small subset of the design tokens in its own `<style>`, so a theme or token change has to be made there too (it reads the saved theme itself and adds `html.light`). [index.html](../../index.html#L36-L39) [index.html](../../index.html#L51-L82) [index.html](../../index.html#L128-L147)

`vercel.json` keeps 13 non-permanent redirects for moved URLs: the old portfolio prototype names go to the app, the retired `resume-v1`, `-v2` and `-v3` (and dark) URLs go to the two surviving resume pages. When a document moves, update the mapping so the old URL lands on the intended page, and test the redirect target including any hash. [vercel.json](../../vercel.json#L5-L71)

## Running it locally

Serve with `npx http-server . -p 8080 -c-1` and open `http://localhost:8080/prototypes/portfolio-combined`. Do not use `python3 -m http.server` or open the file directly for anything involving the splash: the intro redirects to an extensionless URL that only `http-server` resolves. See [Tooling and validation](../operations/tooling-and-validation.md). [README](../../README.md#L12-L26)
