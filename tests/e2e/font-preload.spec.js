// @ts-check
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { SPA } from './support.js';

// The font files the first screen draws with are the ones the head preloads, at every width: one that is used but not
// preloaded is found late through the CSS (a longer critical path), one that is preloaded but unused only competes for the
// network. Syne and the Cormorant initials sit in the identity widget, which phones hide, so their preloads carry a media query.
const html = readFileSync('index.html', 'utf8');
const preloads = [...html.matchAll(/<link\b[^>]*\brel="preload"[^>]*>/g)].map(m => m[0])
  .filter(tag => /as="font"/.test(tag))
  .map(tag => ({ file: /href="assets\/fonts\/([^"]+)"/.exec(tag)?.[1], media: /media="([^"]+)"/.exec(tag)?.[1] ?? 'all' }));
const faces = [...readFileSync('assets/fonts/fonts.css', 'utf8').matchAll(/@font-face\{([^}]*)\}/g)].map(m => m[1])
  .filter(css => /url\(/.test(css))
  .map(css => ({ family: /font-family:'([^']+)'/.exec(css)?.[1], weight: /font-weight:([^;]+);/.exec(css)?.[1].trim(), style: /font-style:(\w+)/.exec(css)?.[1], file: /url\(([^)]+\.woff2)\)/.exec(css)?.[1] }));

test.describe('font preloads', () => {
  test('there is a preload for fonts at all, each naming a shipped file', () => {
    expect(preloads.length).toBeGreaterThan(3);
    for (const p of preloads) expect(faces.map(f => f.file), p.file).toContain(p.file);
  });

  for (const [name, width, height] of [['a phone', 390, 800], ['a desktop', 1440, 900]]) {
    test(`on ${name} the preloaded fonts are exactly the ones the first screen draws with`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto(SPA);
      await page.evaluate(() => document.fonts.ready);
      const used = await page.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').map(f => `${f.family}|${f.weight}|${f.style}`));
      const usedFiles = faces.filter(f => used.includes(`${f.family}|${f.weight}|${f.style}`)).map(f => f.file).sort();
      const applicable = [];
      for (const p of preloads) if (await page.evaluate(m => matchMedia(m).matches, p.media)) applicable.push(p.file);
      expect(applicable.sort()).toEqual(usedFiles);
    });
  }
});
