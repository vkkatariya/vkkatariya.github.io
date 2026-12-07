// @ts-check
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { SPA } from './support.js';

// `/` is the app itself: no splash page, no redirect and no intro, so a visitor lands on the Home page at once.
const asVisitor = page => page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));

test.describe('opening the site', () => {
  test('/ is the app and the Home page is active at once, with nothing covering it', async ({ page }) => {
    const response = await page.goto(SPA);
    expect(response?.status()).toBe(200);
    expect(new URL(page.url()).pathname).toBe('/'); // no redirect to another page
    await expect(page.locator('#pg-home')).toHaveClass(/active/);
    await expect(page.locator('#intro')).toHaveCount(0);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe('hidden');
  });

  test('a real visitor (not automation) gets the same: no intro on a first visit, a reload or a former control hash', async ({ page }) => {
    await asVisitor(page);
    for (const url of [SPA, `${SPA}#stay`, `${SPA}#intro`]) {
      await page.goto(url);
      await expect(page.locator('#pg-home')).toHaveClass(/active/);
      await expect(page.locator('#intro')).toHaveCount(0);
      await expect(page.locator('#shared-nav')).toBeVisible();
    }
  });

  test('a section hash lands on its page straight away (/#projects)', async ({ page }) => {
    await asVisitor(page);
    await page.goto(`${SPA}#projects`);
    await expect(page.locator('#pg-projects')).toHaveClass(/active/);
    expect(new URL(page.url()).hash).toBe('#projects');
  });

  test('the page is not hidden behind scripts: no intro markup, styles or storage flag are left in the file', () => {
    const html = readFileSync('index.html', 'utf8');
    expect(html).not.toMatch(/id="intro"|intro-on|intro-css|vk-intro|intro-end/);
  });
});

test.describe('serving at /', () => {
  test('social meta and canonical point at the site root with absolute image URLs', () => {
    const html = readFileSync('index.html', 'utf8');
    expect(html).toMatch(/og:image" content="https:\/\/vishal-katariya\.com\/assets\/og-image\.png"/);
    expect(html).toMatch(/twitter:image" content="https:\/\/vishal-katariya\.com\/assets\/og-image\.png"/);
    expect(html).toMatch(/<link rel="canonical" href="https:\/\/vishal-katariya\.com\/">/);
    expect(html).toMatch(/og:url" content="https:\/\/vishal-katariya\.com\/">/);
  });

  test('the old app and asset URLs redirect permanently, so shared links and cached og:image URLs keep working', () => {
    const redirects = JSON.parse(readFileSync('vercel.json', 'utf8')).redirects;
    const find = s => redirects.find(r => r.source === s);
    expect(find('/prototypes/portfolio-combined')).toMatchObject({ destination: '/', permanent: true });
    expect(find('/prototypes/portfolio-combined.html')).toMatchObject({ destination: '/', permanent: true });
    expect(find('/prototypes/assets/:path*')).toMatchObject({ destination: '/assets/:path*', permanent: true });
    for (const r of redirects) expect(r.destination, r.source).not.toContain('portfolio-combined');
  });

  test('assets are cacheable for a day, and the versioned font files for a year', () => {
    const headers = JSON.parse(readFileSync('vercel.json', 'utf8')).headers;
    const cache = src => (headers.find(h => h.source === src) || { headers: [] }).headers.find(x => x.key === 'Cache-Control')?.value;
    expect(cache('/assets/:file')).toContain('max-age=86400');
    expect(cache('/assets/fonts/:file')).toMatch(/max-age=31536000.*immutable/);
  });

  test('every local asset the app, the manifest and the resume pages reference exists', async () => {
    const { existsSync } = await import('node:fs');
    const refs = new Set();
    for (const f of ['index.html', 'prototypes/resume/resume.html', 'prototypes/resume/resume-dark.html']) {
      for (const m of readFileSync(f, 'utf8').matchAll(/(?:src|href)="\/?(assets\/[^"#?]+)"/g)) refs.add(m[1]);
    }
    expect(refs.size).toBeGreaterThan(5);
    for (const r of refs) expect(existsSync(r), r).toBe(true);
    expect(JSON.parse(readFileSync('assets/site.webmanifest', 'utf8')).start_url).toBe('/');
  });

  test('the document is cached for a minute and may be served stale for an hour while it revalidates', () => {
    const rule = JSON.parse(readFileSync('vercel.json', 'utf8')).headers.find(h => h.source === '/');
    expect(rule && rule.headers.find(x => x.key === 'Cache-Control')?.value).toBe('public, max-age=60, stale-while-revalidate=3600');
  });

  test('the fonts are self-hosted: no third-party hosts in the CSP or the markup, every font file exists and the inline faces match fonts.css', async () => {
    const { existsSync } = await import('node:fs');
    const csp = JSON.parse(readFileSync('vercel.json', 'utf8')).headers[0].headers.find(h => h.key === 'Content-Security-Policy').value;
    expect(csp).toContain("font-src 'self';");
    expect(csp).not.toMatch(/googleapis|gstatic/);
    const css = readFileSync('assets/fonts/fonts.css', 'utf8');
    for (const f of ['index.html', 'prototypes/resume/resume.html', 'prototypes/resume/resume-dark.html']) expect(readFileSync(f, 'utf8'), f).not.toMatch(/googleapis|gstatic/);
    const files = [...css.matchAll(/url\(([^)]+\.woff2)\)/g)].map(m => m[1]);
    expect(files.length).toBeGreaterThanOrEqual(7);
    for (const f of files) expect(existsSync(`assets/fonts/${f}`), f).toBe(true);
    const { readdirSync } = await import('node:fs');
    expect(readdirSync('assets/fonts').filter(f => f.endsWith('.woff2')).sort(), 'no orphaned font file').toEqual([...new Set(files)].sort());
    const total = files.reduce((n, f) => n + readFileSync(`assets/fonts/${f}`).length, 0);
    expect(total, 'font payload in bytes').toBeLessThan(140000);
    // every web font used in a stack is followed by its size-matched fallback
    const names = [...css.matchAll(/@font-face\{font-family:'([^']+) Fallback'/g)].map(m => m[1]);
    expect(names.sort()).toEqual(['DM Mono', 'JetBrains Mono', 'Outfit', 'Space Grotesk', 'Syne']);
    const html = readFileSync('index.html', 'utf8');
    for (const n of names) expect(html, n).toContain(`'${n} Fallback'`);
    const faces = c => c.split('\n').filter(l => l.startsWith('@font-face')).map(l => l.replace(/url\((?:assets\/fonts\/)?/, 'url(')).join('\n');
    expect(faces(readFileSync('index.html', 'utf8').match(/<style id="fonts-css">([\s\S]*?)<\/style>/)[1].trim())).toBe(faces(css));
  });
});

test.describe('fonts at runtime', () => {
  test('the page loads its fonts from its own origin and makes no third-party font request', async ({ page }) => {
    const hosts = new Set();
    page.on('request', r => { const u = new URL(r.url()); if (u.protocol.startsWith('http')) hosts.add(u.host); });
    await page.goto(SPA);
    await page.evaluate(() => document.fonts.ready);
    const loaded = await page.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/['"]/g, '')));
    expect(loaded).toEqual(expect.arrayContaining(['Outfit', 'Space Grotesk']));
    expect([...hosts]).toEqual(['localhost:3000']);
  });
});
