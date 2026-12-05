import { test, expect } from '@playwright/test';

const SPA = '/prototypes/portfolio-combined.html';
const attrs = page => page.evaluate(() => ['gl', 'gls', 'glb'].map(k => document.documentElement.getAttribute('data-' + k)));
const blur = (page, sel) => page.locator(sel).first().evaluate(e => getComputedStyle(e).backdropFilter);

test.describe('try the glass widget', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
  });

  test('replaces the now and homelab tiles', async ({ page }) => {
    await page.goto(SPA + '#home');
    const w = page.locator('#pg-home .grid > #home-glass');
    await expect(w).toHaveCount(1);
    await expect(w).toHaveClass(/\bs21\b/);
    await expect(w.locator('button')).toHaveCount(8);
    const labels = await page.locator('#pg-home .w .wlbl-row').allTextContents();
    for (const l of labels) expect(l.trim().toLowerCase()).not.toMatch(/^(now|homelab)$/);
  });

  test('defaults: on, light, glow, and those buttons are pressed', async ({ page }) => {
    await page.goto(SPA + '#home');
    expect(await attrs(page)).toEqual(['on', 'light', 'glow']);
    for (const [k, v] of [['gl', 'on'], ['gls', 'light'], ['glb', 'glow']]) {
      await expect(page.locator(`#home-glass button[data-key="${k}"][data-val="${v}"]`)).toHaveAttribute('aria-pressed', 'true');
    }
  });

  test('strong changes the whole site: cards and navbar pills', async ({ page }) => {
    await page.goto(SPA + '#home');
    await page.locator('#home-glass button[data-key="gls"][data-val="strong"]').click();
    expect(await blur(page, '#home-identity')).toContain('blur(28px)');
    expect(await blur(page, '.pill')).toContain('blur(28px)');
  });

  test('off: no blur, no background layer, strength and behind-it disabled', async ({ page }) => {
    await page.goto(SPA + '#home');
    await page.locator('#home-glass button[data-key="gl"][data-val="off"]').click();
    expect(await blur(page, '#home-identity')).toMatch(/blur\(0px\)/);
    expect(await page.locator('#gl-bg').evaluate(e => getComputedStyle(e).display)).toBe('none');
    for (const b of await page.locator('#home-glass button:not([data-key="gl"])').all()) await expect(b).toBeDisabled();
    await expect(page.locator('#home-glass button[data-key="gl"]').first()).toBeEnabled();
  });

  test('the choice survives a reload', async ({ page }) => {
    await page.goto(SPA + '#home');
    await page.locator('#home-glass button[data-key="gls"][data-val="strong"]').click();
    await page.locator('#home-glass button[data-key="glb"][data-val="shapes"]').click();
    await page.reload();
    expect(await attrs(page)).toEqual(['on', 'strong', 'shapes']);
  });

  test('a returning visitor gets the saved look from <head>, before the page is parsed', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('vk-glass', JSON.stringify({ gl: 'on', gls: 'strong', glb: 'plain' }));
      document.addEventListener('DOMContentLoaded', () => {
        window.__atDcl = ['gl', 'gls', 'glb'].map(k => document.documentElement.getAttribute('data-' + k));
      });
    });
    await page.goto(SPA + '#home');
    expect(await page.evaluate(() => window.__atDcl)).toEqual(['on', 'strong', 'plain']);
    expect(await page.locator('head > script#glass-restore').count()).toBe(1);
  });

  for (const junk of ['{oops', '5', 'null', '{"gls":"huge"}', '"strong"', '[]']) {
    test(`junk storage ${junk} falls back to defaults without errors`, async ({ page }) => {
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(j => localStorage.setItem('vk-glass', j), junk);
      await page.goto(SPA + '#home');
      expect(await attrs(page)).toEqual(['on', 'light', 'glow']);
      expect(errors).toEqual([]);
    });
  }

  test('blocked storage: the buttons still work for the visit', async ({ page }) => {
    await page.addInitScript(() => {
      const g = Storage.prototype.getItem, s = Storage.prototype.setItem;
      Storage.prototype.getItem = function (k) { if (k === 'vk-glass') throw new Error('blocked'); return g.call(this, k); };
      Storage.prototype.setItem = function (k, v) { if (k === 'vk-glass') throw new Error('blocked'); return s.call(this, k, v); };
    });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(SPA + '#home');
    await page.locator('#home-glass button[data-key="gls"][data-val="strong"]').click();
    expect((await attrs(page))[1]).toBe('strong');
    expect(errors).toEqual([]);
  });
});
