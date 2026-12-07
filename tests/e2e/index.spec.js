// @ts-check
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { SPA, blockStorage } from './support.js';

// The intro is an overlay inside the app (index.html), not a separate page. Automation (navigator.webdriver) skips it by
// default so the rest of the suite never waits on it; /#intro plays it anyway and /#stay keeps it up.
const STAY = `${SPA}#stay`;
const INTRO = `${SPA}#intro`;
const asVisitor = page => page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
const endedAt = page => page.evaluate(() => (performance.getEntriesByName('intro-end')[0] || {}).startTime);

test.describe('intro overlay (design system)', () => {
  test('shows the logo, the wordmark, the role line, a golden progress bar and soft glow over the loaded app', async ({ page }) => {
    await page.goto(STAY);
    await expect(page.locator('#intro')).toBeVisible();
    await expect(page.locator('#intro .in-mark img')).toHaveAttribute('src', 'assets/logo-192.webp');
    await expect(page.locator('#intro .in-wm')).toHaveText('Vishal Katariya');
    await expect(page.locator('#intro .in-role')).toHaveText('ML · Infra · Full-stack');
    await expect(page.locator('#intro .in-bar i')).toHaveCSS('background-color', 'rgb(224, 192, 138)');
    await expect(page.locator('#intro .in-glow > i')).toHaveCount(4);
    await expect(page.locator('#pg-home')).toHaveClass(/active/); // the app is already routed underneath
    const box = await page.locator('#intro').boundingBox();
    expect(box && Math.round(box.width)).toBe(page.viewportSize()?.width); // it covers the whole viewport
  });

  test('is decoration only: hidden from assistive tech and with nothing to focus', async ({ page }) => {
    await page.goto(STAY);
    await expect(page.locator('#intro')).toHaveAttribute('aria-hidden', 'true');
    await expect(page.locator('#intro a, #intro button, #intro [tabindex]')).toHaveCount(0);
  });

  test('uses the design-system fonts and tokens', async ({ page }) => {
    await page.goto(STAY);
    expect(await page.locator('#intro .in-wm').evaluate(e => getComputedStyle(e).fontFamily)).toContain('Syne');
    expect(await page.locator('#intro .in-role').evaluate(e => getComputedStyle(e).fontFamily)).toContain('JetBrains Mono');
    expect(await page.locator('#intro').evaluate(e => getComputedStyle(e).backgroundColor)).toBe('rgb(27, 28, 29)'); // --i-bg
  });

  test('follows the site theme switch (vk-theme = light)', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('vk-theme', 'light'));
    await page.goto(STAY);
    expect(await page.locator('#intro').evaluate(e => getComputedStyle(e).backgroundColor)).toBe('rgb(236, 236, 236)');
    await expect(page.locator('#intro .in-bar i')).toHaveCSS('background-color', 'rgb(133, 96, 31)');
  });

  test('automation skips it: no overlay and no scroll lock on a normal load', async ({ page }) => {
    await page.goto(SPA);
    await expect(page.locator('#intro')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.classList.contains('intro-on'))).toBe(false);
  });

  test('/#intro plays it, then it fades out, the page stays on / and scrolling is back', async ({ page }) => {
    await page.goto(INTRO);
    await expect(page.locator('#intro')).toBeVisible();
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('hidden');
    await expect(page.locator('#intro')).toHaveCount(0, { timeout: 4000 });
    expect(new URL(page.url()).hash).toBe(''); // the control hash is dropped
    await expect(page.locator('#pg-home')).toHaveClass(/active/);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe('hidden');
  });

  test('the intro is short: it ends within ~1.2s of the page starting', async ({ page }) => {
    await page.goto(INTRO);
    await expect(page.locator('#intro')).toHaveCount(0, { timeout: 4000 });
    const t = await endedAt(page); // measured inside the page, so a slow runner or server does not skew it
    expect(t).toBeGreaterThan(500); // it did play
    expect(t).toBeLessThan(1500);
  });

  test('a real visitor sees it once per tab session: a reload skips it', async ({ page }) => {
    await asVisitor(page);
    await page.goto(SPA);
    await expect(page.locator('#intro')).toBeVisible();
    await expect(page.locator('#intro')).toHaveCount(0, { timeout: 4000 });
    await page.reload();
    await expect(page.locator('#intro')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.classList.contains('intro-on'))).toBe(false);
  });

  test('blocked storage means no intro (it would replay on every reload)', async ({ page }) => {
    await asVisitor(page);
    await blockStorage(page, { session: true });
    await page.goto(SPA);
    await expect(page.locator('#intro')).toHaveCount(0);
  });

  test('reduced motion: a finished screen that leaves quickly', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(INTRO);
    await expect(page.locator('#intro')).toHaveCount(0, { timeout: 3000 });
    expect(await endedAt(page)).toBeLessThan(900);
    await ctx.close();
  });

  test('section hashes still land on their page once the intro is gone (/#projects)', async ({ page }) => {
    await asVisitor(page);
    await page.goto(`${SPA}#projects`);
    await expect(page.locator('#intro')).toBeVisible();
    await expect(page.locator('#pg-projects')).toHaveClass(/active/); // routed underneath already
    await expect(page.locator('#intro')).toHaveCount(0, { timeout: 4000 });
    expect(new URL(page.url()).hash).toBe('#projects');
    await expect(page.locator('#pg-projects')).toHaveClass(/active/);
  });

  test('tapping anywhere on it skips it', async ({ page }) => {
    await page.goto(STAY);
    await page.locator('#intro').click({ position: { x: 20, y: 20 } });
    await expect(page.locator('#intro')).toHaveCount(0, { timeout: 2000 });
    await expect(page.locator('#pg-home')).toHaveClass(/active/);
  });

  test('any key skips it', async ({ page }) => {
    await page.goto(STAY);
    await page.keyboard.press('Space');
    await expect(page.locator('#intro')).toHaveCount(0, { timeout: 2000 });
  });

  test('/#stay keeps it up (previews and screenshots)', async ({ page }) => {
    await page.goto(STAY);
    await page.waitForTimeout(1600);
    await expect(page.locator('#intro')).toBeVisible();
  });

  test('fits a 320px phone without horizontal scroll', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(STAY);
    await page.waitForTimeout(900);
    expect(await page.locator('#intro .in-stage').evaluate(e => e.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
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
