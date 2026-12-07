// @ts-check
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { SPA, goToPage } from './support.js';

// Navigation writes the active Portfolio Page on the root once; the stylesheet reads that attribute instead of asking the
// browser to match `:has(#pg-x.active)` against the whole document after every route change.
const PAGES = ['home', 'projects', 'roadmap', 'about', 'me'];
const current = page => page.evaluate(() => document.documentElement.dataset.page);

test.describe('route attribute', () => {
  test('the root starts on home in the markup, so the first paint already has its page', () => {
    expect(readFileSync('index.html', 'utf8')).toMatch(/<html lang="en" data-page="home">/);
  });

  test('data-page on the root follows every route change', async ({ page }) => {
    await page.goto(SPA);
    expect(await current(page)).toBe('home');
    for (const id of PAGES) {
      await goToPage(page, id);
      expect(await current(page), `after navigating to ${id}`).toBe(id);
      await expect(page.locator(`#pg-${id}`)).toHaveClass(/active/);
    }
  });

  test('Back, Forward and a reload on a section hash keep it in step with the visible page', async ({ page }) => {
    await page.goto(SPA);
    await page.locator('#shared-nav .links a[data-nav="projects"]').click(); // a link click pushes a history entry, showPage() alone does not
    await expect(page.locator('#pg-projects')).toHaveClass(/active/);
    await page.locator('#shared-nav .links a[data-nav="about"]').click();
    await expect(page.locator('#pg-about')).toHaveClass(/active/);
    expect(await current(page)).toBe('about');
    await page.goBack();
    await expect(page.locator('#pg-projects')).toHaveClass(/active/);
    expect(await current(page)).toBe('projects');
    await page.goForward();
    await expect(page.locator('#pg-about')).toHaveClass(/active/);
    expect(await current(page)).toBe('about');
    await page.goto(`${SPA}#roadmap`);
    await page.reload();
    await expect(page.locator('#pg-roadmap')).toHaveClass(/active/);
    expect(await current(page)).toBe('roadmap');
  });

  test('page-keyed rules still pick the right theme: the Home topbar pills are steel blue in light and pale blue in dark', async ({ browser }) => {
    const border = async theme => {
      const context = await browser.newContext();
      await context.addInitScript(t => localStorage.setItem('vk-theme', t), theme);
      const page = await context.newPage();
      await page.goto(SPA);
      const value = await page.locator('#shared-nav .top .pill, #shared-nav .pill').first().evaluate(e => getComputedStyle(e).borderTopColor);
      await context.close();
      return value;
    };
    expect(await border('dark')).toBe('rgba(190, 218, 244, 0.34)');
    expect(await border('light')).toBe('rgba(70, 112, 150, 0.3)');
  });

  test('the stylesheet no longer matches the active page with :has(#pg-…)', () => {
    const css = [...readFileSync('index.html', 'utf8').matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css.match(/:has\(#pg-[^)]*\)/g) || []).toEqual([]);
    expect((css.match(/\[data-page="(home|projects|roadmap|about|me)"\]/g) || []).length, 'page rules read the attribute').toBeGreaterThan(20);
  });

  test('the page accent out-ranks the default accent by specificity, not by source order', () => {
    const css = [...readFileSync('index.html', 'utf8').matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const id of ['projects', 'about', 'roadmap']) expect(css, `--gl-a for ${id}`).toContain(`html:root[data-page="${id}"]{--gl-a:`);
  });

  test('no rule on the root or body asks :has() about the rest of the document (each such rule is re-matched on every DOM change)', () => {
    const css = [...readFileSync('index.html', 'utf8').matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
    const rootHas = [...css.matchAll(/(?:^|[,{};])\s*((?:html|:root|body)[^{,}]*:has\([^{,}]*)/g)].map(m => m[1].trim().slice(0, 80));
    expect(rootHas).toEqual([]);
  });

  test('the sound button hides while the search dialog is open', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto(SPA);
    await expect(page.locator('.sfx-fab')).toBeVisible();
    await page.keyboard.press('Control+k');
    await expect(page.locator('#sxOv')).toBeVisible();
    await expect(page.locator('.sfx-fab')).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(page.locator('.sfx-fab')).toBeVisible();
  });

  test('on the Roadmap at exactly 560px the search button rides above the bottom nav, and drops back on other pages', async ({ page }) => {
    await page.setViewportSize({ width: 560, height: 800 }); // the one width where the search button exists (560px and below) and the Roadmap nav is still a bottom pill (560px and above)
    await page.goto(SPA);
    await goToPage(page, 'roadmap');
    await expect.poll(() => page.locator('.pill.sx-fab').evaluate(e => getComputedStyle(e).bottom)).toBe('84px');
    await goToPage(page, 'home');
    await expect.poll(() => page.locator('.pill.sx-fab').evaluate(e => getComputedStyle(e).bottom)).not.toBe('84px');
  });
});
