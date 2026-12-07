# Fonts Directory

> **Note (2026-06-27):** NDOT font files were removed. The `--font-ndot` CSS variable now points to `'Space Grotesk', sans-serif` as a one-line cascade for all 29 selectors that previously used NDOT. User feedback after deploying the site: the dot-matrix NothingOS aesthetic didn't suit the deployed portfolio.

## Vendored fonts

The site fonts are self-hosted: latin-subset `woff2` files (the same files Google Fonts serves, SIL Open Font License), so there is no third-party request and the CSP allows `font-src 'self'` only. File names carry the Google version (`outfit-v15.woff2`), so `vercel.json` can cache `/assets/fonts/*` for a year as `immutable`; a new version means a new file name.

- `fonts.css` holds the `@font-face` rules for the resume pages (`<link rel="stylesheet" href="/assets/fonts/fonts.css">`). `index.html` inlines the same rules (with `assets/fonts/` URLs) to save a request; a test keeps the two in sync, so edit both.
- Only the latin subset is shipped; the rare character outside it falls back to the system font.
- `index.html` preloads the four fonts the first paint needs (Syne, Cormorant Garamond italic, Space Grotesk, Outfit); the rest load on use.
- To add or update a font: download the latin `woff2` from the Google Fonts CSS, add it here with its version in the name, then add its rule to `fonts.css` and to the inline `<style id="fonts-css">`.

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