---
type: concept
title: Performance model
description: Why the single-file portfolio is fast and what keeps it that way - viewport-aware font preloads, cache lifetimes, a Home clock that writes only what changed, a flip board without forced layouts, matchMedia at parse time, batched reads before writes - and what local measurement could and could not reproduce versus PageSpeed.
tags: [performance, lcp, layout, preload, cache, pagespeed, playwright]
verified:
  - by: openwiki/0.9.0
    at: 2026-12-19T18:36:07.811Z
sources:
  - id: openwiki-source-f8d10828394c4129061d5b0e
    resource: repo://index.html
  - id: openwiki-source-487b28a029edcfe1e7c016b0
    resource: repo://tasks/DEVLOG.md
  - id: openwiki-source-ba90a86a57e3e822713e4830
    resource: repo://tasks/todo.md
  - id: openwiki-source-9fd312964d7d2d4a59e013f8
    resource: repo://tests/e2e/font-preload.spec.js
  - id: openwiki-source-536157a0399a62ea4d3aee76
    resource: repo://tests/e2e/playful-widgets.spec.js
generated: { by: "claude-code", at: "2026-12-19T18:36:07.811Z" }
---

# Performance model

**Mental model:** one file, two budgets. The page is already cheap to download (no build, self-hosted fonts, a 60-second HTML cache), so what moves the numbers is what the page does in its first seconds: how many layouts it forces and which text node happens to be the largest paint. Each rule below exists because a measurement pointed at it, and each has a spec that fails if it regresses.

```mermaid
flowchart LR
    subgraph Download["Download cost"]
        Fonts["7 self-hosted woff2, preloaded per viewport"]
        Cache["HTML 60 s, assets 1 day, fonts immutable"]
    end
    subgraph Startup["Startup work"]
        MM["matchMedia, not innerWidth, while parsing"]
        Batch["layout reads batched before writes"]
    end
    subgraph Paint["Paint candidates"]
        Clock["clock writes only on change"]
        Flip["flip board via Web Animations"]
    end
    Download --> Startup --> Paint --> Metrics["LCP, TBT, forced reflow"]
```

## The rules, with their evidence

| Symptom | Cause | Fix | Guard spec |
|---|---|---|---|
| Mobile LCP about 2.3 s in PageSpeed | the Home clock rewrote its three text nodes every second, and the first rewrite (about 1.1 s in) counted as a late LCP candidate | `put(el, v)` assigns `textContent` only when the value differs | `playful-widgets.spec.js`: a tick that changes nothing leaves the DOM alone; the minute rollover test proves it still follows the time |
| "Forced reflow" of about 40 ms at load | `window.innerWidth` in the activity-grid setup laid the page out inside the parser | `matchMedia('(max-width:560px)')` answers the same question (20 columns on a phone, 26 on a desktop) | a spec counts `innerWidth` reads while `readyState` is `loading` |
| About 210 forced layouts per flip-board play | each cell restarted its CSS animation by removing a class, reading `offsetWidth` and adding it back | `flipOnce` cancels and starts a Web Animation with the same keyframes and 120 ms duration | a spec reads Chrome's layout counter across a tap and requires fewer than 60 |
| Preloaded fonts the phone never draws, late-found fonts the first screen needs | Syne and the Cormorant initials belong to the identity widget, which phones hide | those two preloads carry `media="(min-width:561px)"`; DM Mono 400 and 500 and JetBrains Mono preload everywhere | `font-preload.spec.js`: on a phone and on a desktop the applicable preloads equal the fonts actually loaded |
| Layout work while checking grids | reading geometry between writes | `balanceBars` collects every read first and writes only attributes that changed | none for the batching itself; the layout specs at each width only check the resulting bars and grid |

[Clock](../../index.html#L7960-L7965) [matchMedia](../../index.html#L7131-L7131) [Flip](../../index.html#L7991-L8009) [Batching](../../index.html#L7418-L7432) [Preloads](../../index.html#L179-L185) [Clock spec](../../tests/e2e/playful-widgets.spec.js#L43-L67) [Parse spec](../../tests/e2e/playful-widgets.spec.js#L69-L87) [Flip spec](../../tests/e2e/playful-widgets.spec.js#L89-L100) [Preload spec](../../tests/e2e/font-preload.spec.js#L18-L33)

## Cache lifetimes

HTML at `/` is cached for 60 seconds with an hour of stale-while-revalidate, so a release reaches visitors within about a minute; other assets get one day plus a week of stale-while-revalidate; the font files are cached for a year as immutable and carry their version in the file name, so a new version is a new name. The Pages mirror cannot set headers at all. See [Hosting and network gating](../integrations/hosting-and-network-gating.md). [vercel.json](../../vercel.json#L119-L145)

## What was measured, and what was not

The numbers below are as the DEVLOG and todo record them; they are local or simulated, not field data.

- **Local Lighthouse (simulated mobile, five runs):** after the clock change the score went from 96 to 100, 100, 99, 100, 100 and simulated LCP from 2777 to 1727 ms. With the clock interval removed the only LCP candidate was the logo at about 190 ms. The page looks the same; the visible load did not change, only the metric.
- **Layouts (Playwright at 4x CPU):** layouts in the first 4 s after load fell from 232 to 22 on a desktop and from 236 to 34 on a phone after the flip-board change.
- **Preloads:** simulated mobile LCP went from 2927 to 2777 ms, score 95 to 96.
- **PageSpeed after the release:** mobile 98 (was 96), desktop 100, Speed Index 1.9 s, LCP 2.3 s, TBT 0, CLS 0.
- **Not reproduced:** the 4.5 s mobile Speed Index from the earlier report (1.1 s locally, 1.9 s on the live site); removing the flip-board autoplay moved it by only 3 percent. This container renders about 43 ms per frame, so it cannot judge real-time smoothness.
- **Measured and left alone:** a Home-only document saves about 21 KB compressed with LCP unchanged; minifying the inline CSS would save about 14 KB compressed but needs a build step; the non-composited element PageSpeed reports is the flip board's `clip-path`, and the old CSS keyframes produced the same item.

[DEVLOG](../../tasks/DEVLOG.md#L64-L71) [DEVLOG](../../tasks/DEVLOG.md#L84-L86) [todo](../../tasks/todo.md#L188-L191)

## Keeping it fast

When a change touches startup or the Home widgets, re-check three things: no layout-forcing read (`innerWidth`, `offsetWidth`, `getBoundingClientRect`) between writes at load, no per-second text rewrite that could become the largest paint, and a preload list that still equals what the first screen draws. The specs above fail loudly for the first and third; the second is covered by the clock test. After a release, run PageSpeed three times and compare medians, since one run varies.

## Related pages

- [Design system](../concepts/design-system.md)
- [Mental models](../concepts/mental-models.md)
- [Runtime services](../integrations/runtime-services.md)
- [Testing and release](testing-and-release.md)
