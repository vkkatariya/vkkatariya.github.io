---
type: workflow
title: Editing the portfolio and resume prototypes
description: Safe maintenance workflow for the static HTML portfolio, its visual conventions, resume variants, intro redirect, and Vercel redirects. Explains which artifacts are authoritative and how to verify affected routes and rendering.
tags: [portfolio, prototypes, workflow, validation]
verified:
  - by: openwiki/0.9.0
    at: 2026-11-12T14:54:45.447Z
sources:
  - id: openwiki-source-a2371d6362e5db4bc834ad03
    resource: repo://CLAUDE.md
  - id: openwiki-source-f8d10828394c4129061d5b0e
    resource: repo://index.html
  - id: openwiki-source-eac8842841e0eba9e400dd52
    resource: repo://prototypes/resume/resume-dark.html
  - id: openwiki-source-221fbb4f7c039d641575d9f1
    resource: repo://prototypes/resume/resume-v1.html
  - id: openwiki-source-c1e66d7962e0bcbc210a34f9
    resource: repo://prototypes/resume/resume-v2-dark.html
  - id: openwiki-source-8b8891c6d1a2f5ee967fee89
    resource: repo://prototypes/resume/resume-v2.html
  - id: openwiki-source-9ec782b17a92b1501a3def90
    resource: repo://prototypes/resume/resume-v3-dark.html
  - id: openwiki-source-42d389a008937d380298c161
    resource: repo://prototypes/resume/resume-v3.html
  - id: openwiki-source-18b3e09543d9aec927479a89
    resource: repo://prototypes/resume/resume.html
  - id: openwiki-source-55831e92f29f8b3e9d43f58b
    resource: repo://vercel.json
generated: { by: "openwiki/0.9.0", at: "2026-11-12T14:54:45.447Z" }
---

# Editing the portfolio and resume prototypes

## Identify the artifact before editing

The deployed portfolio is currently a static, hand-maintained HTML prototype, not an application with a compilation pipeline. The principal portfolio surface is `prototypes/portfolio-combined.html`; its pages are presented within that combined prototype. Treat this file as the primary source of truth for portfolio page behavior and styling rather than editing a historical standalone route. `index.html` is a separate intro splash which forwards visitors to the combined prototype; it is not the portfolio itself. The root Vercel configuration declares no framework build (`framework: null`) and publishes the repository root (`outputDirectory: "."`).

Resume pages are standalone HTML files under `prototypes/resume/`. The directory contains the base `resume.html`, a dark counterpart, and numbered v1/v2/v3 variants including dark versions for v2 and v3. Check the exact existing files and route mappings before adding or removing a variant; these are distinct served documents, not routes in the combined portfolio SPA.

For context on the broader runtime and visual tokens, see [Application and Runtime](../architecture/application-and-runtime.md) and [Design System](../concepts/design-system.md). For validation conventions, see [Tooling and Validation](../operations/tooling-and-validation.md).

## Change workflow

1. **Trace the user-visible route.** Determine whether the change belongs in the combined portfolio, the splash (`index.html`), a resume document, or a redirect. Search `vercel.json` and the relevant HTML for links, IDs, navigation, and shared styles before editing.
2. **Preserve the static-site contract.** Do not introduce assumptions about a build output or framework transformation: Vercel serves the repository root and the HTML artifacts are directly addressable. Keep relative asset URLs valid from the document's location, especially for files nested under `prototypes/resume/`.
3. **Follow the established visual language.** Consult the CSS custom properties and theme behavior in the combined prototype when changing its visual system. The intro repeats a deliberately limited subset of the design tokens in its inline CSS; if changing a shared token or theme convention, check both locations rather than assuming the splash inherits styles. Keep dark/light behavior, responsive layout, and reduced-motion handling aligned with the edited surface.
4. **Keep routes intentional.** `vercel.json` uses non-permanent (307) redirects for legacy prototype URLs and resume aliases. When moving/renaming a document, update the mapping so the old URL resolves to the intended current artifact. Do not point a resume alias at the portfolio SPA or silently remove a compatibility route. Preserve `cleanUrls` behavior and verify the final destination including any SPA hash.
5. **Review the complete diff and affected surfaces.** Check for broken links, duplicate IDs, missing assets, unintended inline style divergence, and any outdated route references. Do not edit generated or unrelated prototype/archive material merely because it is adjacent.

## Intro and navigation behavior

The splash uses `index.html` to render its own themed intro, then forwards to `/prototypes/portfolio-combined`. Its script maps only the recognized `#home`, `#projects`, `#roadmap`, and `#about` hashes through to the portfolio. `/#stay` is an explicit preview escape hatch that leaves the intro visible. On the first visit in a tab session it plays the short animation and redirects; later visits in that tab skip it using `sessionStorage` key `vk-intro`. If storage is blocked, the intro still plays. The splash reads `localStorage` key `vk-theme` to apply the light theme when selected, otherwise remains dark; storage access failure is handled by retaining the default. The logo link itself is also a direct entry point. Its no-JavaScript fallback redirects after two seconds, while JavaScript controls normal forwarding and hash handling.

When editing this flow, preserve the distinction between preview (`#stay`) and forwarding hashes, the `location.replace` navigation behavior, and the reduced-motion path. Check the intro's canonical URL, prefetch, no-JS redirect, and logo href together if the portfolio destination changes.

## Resume and redirect lifecycle

Resume aliases in `vercel.json` direct old root-level-style paths to matching documents below `prototypes/resume/`; the basic `/prototypes/resume` and `/prototypes/resume-dark` routes map to the corresponding base files, while numbered aliases map to v1/v2/v3 files. These redirects are 307, allowing the route target to be changed without asserting permanent browser caching. Update document links and redirect entries as one change when a variant is renamed. Avoid inventing a variant URL unless its destination file exists.

The redirect table also preserves legacy standalone portfolio paths by routing them to the combined SPA, sometimes with a section hash (for example about, projects, roadmap). Test that the path, status/redirect target, and hash destination remain appropriate after changing a page name or section identifier.

## Focused verification

The repository's current workflow documents opening `prototypes/portfolio-combined.html` directly in a browser; a local HTTP server is useful when checking real URL behavior and relative assets:

```bash
python3 -m http.server 8080
```

Then inspect `http://localhost:8080/prototypes/portfolio-combined.html`, the intro at `/`, and the affected resume HTML route. Browser-check both themes where applicable, narrow and wide viewports, keyboard/focus behavior, reduced-motion behavior, and browser-console/network failures. For the intro, explicitly check `/#stay`, a supported hash such as `/#projects`, first-visit versus repeat-visit behavior, and storage-disabled fallback. Validate the Vercel redirects against `vercel.json` and the actual destination files; local static hosting does not itself emulate Vercel redirect rules. Run the relevant repository smoke tests when they cover the changed surface, but do not treat a successful static HTML open as verification of redirect configuration.
