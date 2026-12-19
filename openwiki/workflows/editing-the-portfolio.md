---
type: workflow
title: Editing the portfolio
description: The safe edit loop for this single-file site - where each kind of change belongs, which guard spec objects to what, test-first checks, branch and commit rules (no AI attribution), the DEVLOG entry, and the pull request into dev and release to main.
tags: [workflow, editing, guard-specs, git, devlog, redirects, rules]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-19T18:36:07.811Z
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
  - id: openwiki-source-9fd312964d7d2d4a59e013f8
    resource: repo://tests/e2e/font-preload.spec.js
  - id: openwiki-source-80d6d699484169983177c202
    resource: repo://tests/e2e/route-attribute.spec.js
  - id: openwiki-source-b3f11f7e818953f422d7bab5
    resource: repo://tests/unit/_loader.mjs
  - id: openwiki-source-55831e92f29f8b3e9d43f58b
    resource: repo://vercel.json
generated: { by: "claude-code", at: "2026-12-19T18:36:07.811Z" }
---

# Editing the portfolio

**Mental model:** small change, cheap check, one record. Find the one file the change belongs to, make the smallest edit, let the guard specs object, then leave a DEVLOG entry so the next session is not blind.

```mermaid
flowchart TD
    Read["Read CONTEXT, last DEVLOG entries, todo, lessons"] --> Branch["branch off dev: feat/ fix/ docs/ ..."]
    Branch --> Find["find the artifact and trace the route"]
    Find --> Test["write the failing check first"]
    Test --> Edit["smallest edit"]
    Edit --> Checks["lint:html, test:unit, npm test"]
    Checks -->|"a guard fails"| Edit
    Checks --> Look["check both themes, narrow and wide, focus, reduced motion"]
    Look --> Log["DEVLOG entry at the top"]
    Log --> PR["commit type(scope), PR into dev"]
    PR --> Release["release: PR dev into main, owner's word"]
```

## Read first, then identify the artifact

Before meaningful work an agent reads `CONTEXT.md`, the latest entries of `tasks/DEVLOG.md`, `tasks/todo.md` and `tasks/lessons.md`, and states what it understood. A session ends with a new DEVLOG entry at the top of `tasks/DEVLOG.md`; a pull request without one fails the DEVLOG check. [CLAUDE](../../CLAUDE.md#L7-L14) [DEVLOG check](../../.github/workflows/devlog.yml#L1-L28)

The deployed portfolio is a static, hand-maintained site whose principal surface is `index.html`; Vercel has no framework build and publishes the repository root. [CLAUDE](../../CLAUDE.md#L239-L255) [vercel.json](../../vercel.json#L1-L5)

| Change | File |
|---|---|
| Any section, widget, style or behaviour of the site | `index.html` (served at `/`) |
| Logos, favicons, the CV and the self-hosted fonts | `assets/` (a file nothing references fails the dead-surface spec) |
| The resume | `prototypes/resume/resume.html` or `resume-dark.html` (standalone A4 pages) |
| A moved or renamed URL | `vercel.json` redirects |
| Something that must not be published | `.vercelignore` (and keep it out of git if private) |

Background is in [Application and runtime](../architecture/application-and-runtime.md) and [Visual design system](../concepts/design-system.md).

## If you change X, expect guard Y

| If you change | Expect | Why |
|---|---|---|
| CSS: add a selector or class | `dead-surface` | every class or id in CSS must appear in the markup or script; a page-scoped rule may only name classes that page has |
| CSS: add `!important` or a blur | `css-budget` | ceilings of 7 each; the blur recipe must read `--gl-blur`; no `html:root:root` |
| CSS: match the active page | `route-attribute` | use `html[data-page="..."]`, never `:has(#pg-...)` and no root `:has()` rules |
| A font or its preload | `font-preload` | the preload list must equal what the first screen loads, per viewport |
| An asset in `assets/` | `dead-surface` | an unreferenced file fails |
| A redirect or a moved page | `phone-and-legacy` | removed or moved pages must redirect, old resume URLs must land on pages that exist |
| Startup or Home widgets | the playful-widgets specs | no layout-forcing read while parsing, a no-write clock tick, few layouts per flip |

The numbers and the specs are described in [Testing and release](../operations/testing-and-release.md). [css-budget](../../tests/e2e/css-budget.spec.js#L22-L59) [dead-surface](../../tests/e2e/dead-surface.spec.js#L18-L57) [route-attribute](../../tests/e2e/route-attribute.spec.js#L11-L95) [font-preload](../../tests/e2e/font-preload.spec.js#L18-L33)

## Where logic belongs inside the app

Page-independent behaviour lives in small factory modules in the `glass-restore`, `sfx-js` and `vk-core` scripts; the single `vk-app` script wires them to the DOM. New logic that does not need the page goes into `vk-core` as a factory with injected dependencies (storage, synth, random source), is exposed on `VKCore`, and gets a `tests/unit/*.test.mjs` file beside the others. Persistence goes through the Preference Store, theme and glass through Appearance, and page changes through the navigation module, whose first subscriber writes `data-page` on the root so CSS can read it. [VKCore](../../index.html#L6991-L7021) [Navigation](../../index.html#L6294-L6345) [data-page](../../index.html#L7659-L7659) [Loader](../../tests/unit/_loader.mjs#L1-L14)

## Rules that prevent known mistakes

These come from `tasks/lessons.md` and are summarised in `CLAUDE.md`:

- Before changing a CSS property, grep for duplicate selectors at the same specificity; the later rule wins.
- Map the real layout with a `getBoundingClientRect()` sweep before touching the widget grid, and prefer HTML auto-placement over explicit grid lines.
- Never place `position: fixed` elements inside a transformed element, and re-observe `IntersectionObserver` targets after a page becomes visible.
- For any element you fix, grep the whole file for every script that writes to its id; the last one to run wins.
- Add no external dependencies without asking, and never expose `/me` content on a public host.
- Browser overrides in the Playwright config belong under `launchOptions`, not directly under `use`.

[CLAUDE](../../CLAUDE.md#L324-L349) [Lessons](../../tasks/lessons.md#L9-L21)

## Commits, PRs and branches

1. Branch off `dev` as `feat/<name>`, `fix/<name>`, `docs/<name>`, `chore/<name>`, `perf/<name>`, `style/<name>` or `refactor/<name>`; the repository forbids naming a branch after an agent or tool.
2. Make the smallest change that does the job and trace the visible route first (page, hash, redirect, nav link, shared ids).
3. Run `npm run lint:html`, `npm run test:unit` and the relevant Playwright specs, then the full `npm test` before pushing. See [Tooling and validation](../operations/tooling-and-validation.md).
4. Commit as `<type>(<scope>): <description>`. The repository states plainly that **no AI attribution** goes into commits or pull requests: no `Co-Authored-By:` lines, no `Claude-Session:` or session links, no "Generated with ..." footers. Confirm the branch and review `git diff --staged` first.
5. Add the DEVLOG entry, open a pull request into `dev`, and release through a pull request from `dev` to `main`.

[AGENTS](../../AGENTS.md#L118-L122) [CLAUDE](../../CLAUDE.md#L128-L193)

## Redirects and removed pages

There is no entry splash: `/` is the app. When a document or asset moves, `vercel.json` keeps the old URL working: the old `/prototypes/portfolio-combined(.html)` and `/prototypes/assets/*` URLs redirect permanently to `/` and `/assets/*`, and 13 non-permanent redirects send the old prototype names to the app (or a hash section) and the retired resume versions to the two surviving resume pages. A moved or renamed document needs its mapping updated, and a spec checks that old resume URLs still land on pages that exist. [vercel.json](../../vercel.json#L5-L86) [Redirect spec](../../tests/e2e/phone-and-legacy.spec.js#L73-L89) [Routes and site map](../concepts/routes-and-site-map.md)

## Running it locally

Serve with `npx http-server . -p 8080 -c-1` and open `http://localhost:8080/`. Serve over HTTP rather than opening the file, because the resume pages link assets by absolute `/assets/...`. [README](../../README.md#L14-L26)

## Related pages

- [Visual design system](../concepts/design-system.md)
- [Mental models](../concepts/mental-models.md)
- [Testing and release](../operations/testing-and-release.md)
