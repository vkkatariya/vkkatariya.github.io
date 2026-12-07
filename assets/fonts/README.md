# Fonts Directory

> **Note (2026-06-27):** NDOT font files were removed. The `--font-ndot` CSS variable now points to `'Space Grotesk', sans-serif` as a one-line cascade for all 29 selectors that previously used NDOT. User feedback after deploying the site: the dot-matrix NothingOS aesthetic didn't suit the deployed portfolio.

## Vendored fonts

The site fonts are self-hosted: latin-subset `woff2` files (the same files Google Fonts serves, SIL Open Font License), so there is no third-party request and the CSP allows `font-src 'self'` only. File names carry the Google version (`outfit-v15.woff2`), so `vercel.json` can cache `/assets/fonts/*` for a year as `immutable`; a new version means a new file name.

- `fonts.css` holds the `@font-face` rules for the resume pages (`<link rel="stylesheet" href="/assets/fonts/fonts.css">`). `index.html` inlines the same rules (with `assets/fonts/` URLs) to save a request; a test keeps the two in sync, so edit both.
- Only the latin subset is shipped; the rare character outside it falls back to the system font.
- Trimmed to what the site uses (133KB in 7 files, was 204KB): Cormorant Garamond is the 700 italic cut to the capital letters (the `V`/`K` initials, 3.7KB), Syne is pinned to its 800 weight (13.7KB), DM Mono has the 400 and 500 cuts only. Outfit, Space Grotesk and JetBrains Mono stay the full variable files (limiting their weight axis made the files no smaller).
- `index.html` preloads every font file the first screen draws with: Space Grotesk, Outfit, DM Mono 400 and 500 and JetBrains Mono everywhere, Syne and the Cormorant initials only above 560px (phones hide the identity widget that uses them). `tests/e2e/font-preload.spec.js` fails if a used file is not preloaded or a preloaded one goes unused; change the list when a new font reaches the first screen.
- Each family except Cormorant has a size-matched `* Fallback` face (a local Arial or Courier New with `size-adjust` and ascent/descent overrides computed from the font's metrics), placed right after the web font in every `font-family` stack, so text keeps its width and line height while the font loads.
- To add or update a font: download the latin `woff2` from the Google Fonts CSS, trim it (`fontTools.varLib.instancer` to pin or limit the weight axis, `fontTools.subset` for glyphs, output `woff2`; needs `pip install fonttools brotli`, a dev-time tool, not a site dependency), add it here with its version in the name, then add its rule (and a fallback face) to `fonts.css` and to the inline `<style id="fonts-css">`, and its fallback to the stacks that use it.

| Font | Use |
|---|---|
| Cormorant Garamond | Hero titles, calligraphic initials |
| Space Grotesk | Display, body, NDOT replacement |
| Outfit | Body text |
| DM Mono | Monospace labels, numbers |
| JetBrains Mono | Topbar metadata, monospace labels |
| Syne | About / projects page hero titles |

## Historical: NDOT (removed 2026-06-27)

NDOT 55 Regular and NDOT 55 Caps were vendored here from `xeji01/nothingfont` (community mirror) for NothingOS-style accents across widgets, topbar, and timeline entries. User feedback after the public deploy was that the dotted geometric character didn't fit the deployed aesthetic, so the font files were removed and the `--font-ndot` variable was repointed to Space Grotesk.

**Lesson recorded in `tasks/lessons.md`** — when user evaluates a deployed site (not the dev preview), font + color + spacing feedback is more reliable than during dev.