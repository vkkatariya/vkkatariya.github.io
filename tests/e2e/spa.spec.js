// @ts-check
import { test, expect } from '@playwright/test';
import { SPA, goToPage, blockStorage, presetTheme, settled, resolveColour } from './support.js';
import { readFileSync } from 'node:fs';

// ─── SPA Navigation ──────────────────────────────────────────────────────────

test.describe('SPA navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(SPA);
  });

  test('home page is active by default', async ({ page }) => {
    await expect(page.locator('#pg-home')).toHaveClass(/active/);
  });

  test('nav link shows projects page', async ({ page }) => {
    await page.locator('#shared-nav .links a[href="#projects"]').click();
    await expect(page.locator('#pg-projects')).toHaveClass(/active/);
    await expect(page.locator('#pg-home')).not.toHaveClass(/active/);
  });

  test('nav link shows roadmap page', async ({ page }) => {
    await page.locator('#shared-nav .links a[href="#roadmap"]').click();
    await expect(page.locator('#pg-roadmap')).toHaveClass(/active/);
  });

  test('nav link shows about page', async ({ page }) => {
    await page.locator('#shared-nav .links a[href="#about"]').click();
    await expect(page.locator('#pg-about')).toHaveClass(/active/);
  });

  test('hash routing navigates to correct page on initial load', async ({ page }) => {
    await page.goto(SPA + '#projects');
    await expect(page.locator('#pg-projects')).toHaveClass(/active/);
    await expect(page.locator('#pg-home')).not.toHaveClass(/active/);
  });

  test('unknown hash falls back to home page', async ({ page }) => {
    await page.goto(SPA + '#nonexistent');
    await expect(page.locator('#pg-home')).toHaveClass(/active/);
  });

  test('roadmap page reveals roadmap nav and hides shared nav', async ({ page }) => {
    await page.locator('#shared-nav .links a[href="#roadmap"]').click();
    await expect(page.locator('#shared-nav')).toHaveClass(/nav-hidden/);
    await expect(page.locator('#roadmap-internal-nav')).toHaveClass(/nav-visible/);
  });

  test('navigating away from roadmap restores shared nav', async ({ page }) => {
    // Reset to home first (test #44 may have left us on roadmap with nav-links hidden)
    await goToPage(page, 'home');
    await expect(page.locator('#pg-home')).toHaveClass(/active/);
    // Navigate via VKNav — once on roadmap the nav links are visibility:hidden
    // and Playwright clicks on hidden links timeout inconsistently (test flake root cause)
    await goToPage(page, 'roadmap');
    await expect(page.locator('#shared-nav')).toHaveClass(/nav-hidden/);
    // nav-links are visibility:hidden while roadmap is active; call goToPage directly
    await goToPage(page, 'home');
    // Wait for the page transition to complete (pg-home gets .active + page-visible)
    await expect(page.locator('#pg-home')).toHaveClass(/active/);
    await expect(page.locator('#shared-nav')).not.toHaveClass(/nav-hidden/);
  });
});

// ─── Theme Toggle ─────────────────────────────────────────────────────────────

test.describe('theme toggle', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(SPA);
  });

  test('dark theme is active by default', async ({ page }) => {
    await expect(page.locator('html')).not.toHaveClass(/light/);
  });

  test('clicking theme button switches to light mode', async ({ page }) => {
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveClass(/light/);
  });

  test('clicking theme button twice returns to dark mode', async ({ page }) => {
    await page.locator('#themeBtn').click();
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).not.toHaveClass(/light/);
  });

  test('light mode preference is saved to localStorage', async ({ page }) => {
    await page.locator('#themeBtn').click();
    const theme = await page.evaluate(() => localStorage.getItem('vk-theme'));
    expect(theme).toBe('light');
  });

  test('dark mode preference is saved to localStorage', async ({ page }) => {
    await page.locator('#themeBtn').click();
    await page.locator('#themeBtn').click();
    const theme = await page.evaluate(() => localStorage.getItem('vk-theme'));
    expect(theme).toBe('dark');
  });
});

// ─── Mobile nav ──────────────────────────────────────────────────────────────
// The reference NavPill has no hamburger: the links pill shows icons (plus the active label at
// <=1000px), and is icon-only at <=560px so all four links stay in view.

test.describe('mobile nav', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test.beforeEach(async ({ page }) => {
    await page.goto(SPA);
  });

  test('there is no hamburger menu', async ({ page }) => {
    await expect(page.locator('#navMenuBtn')).toHaveCount(0);
    await expect(page.locator('#navMenuOverlay')).toHaveCount(0);
  });

  test('topbar fits the viewport without horizontal page scroll', async ({ page }) => {
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(sw).toBeLessThanOrEqual(375);
    await expect(page.locator('#shared-nav .tools')).toBeInViewport();
  });

  test('all four links are icon-only and in view', async ({ page }) => {
    for (const pg of ['home', 'projects', 'roadmap', 'about']) {
      const link = page.locator(`#shared-nav .links a[href="#${pg}"]`);
      await expect(link).toBeInViewport();
      await expect(link).toHaveAttribute('aria-label', pg);
      await expect(link.locator('span')).toBeHidden();
    }
  });

  test('tapping a link navigates and moves aria-current', async ({ page }) => {
    await page.locator('#shared-nav .links a[href="#projects"]').click();
    await expect(page.locator('#pg-projects')).toHaveClass(/active/);
    await expect(page.locator('#shared-nav .links a[href="#projects"]')).toHaveAttribute('aria-current', 'true');
    await expect(page.locator('#shared-nav .links a[href="#home"]')).not.toHaveAttribute('aria-current', 'true');
  });

  test('topbar stays pinned while scrolling', async ({ page }) => {
    await page.evaluate(() => window.scrollTo(0, 600));
    const top = await page.locator('#shared-nav .tools').evaluate(e => Math.round(e.getBoundingClientRect().top));
    expect(top).toBeLessThanOrEqual(20);
    expect(top).toBeGreaterThanOrEqual(0);
  });
});

// ─── Roadmap Modal ────────────────────────────────────────────────────────────

test.describe('roadmap modal', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(SPA);
    await page.locator('#shared-nav .links a[href="#roadmap"]').click();
    await expect(page.locator('#pg-roadmap')).toHaveClass(/active/);
  });

  test('modal is closed by default', async ({ page }) => {
    await expect(page.locator('#modal-overlay')).not.toHaveClass(/open/);
  });

  test('clicking expand button opens modal', async ({ page }) => {
    await page.locator('[data-expand]').first().click();
    await expect(page.locator('#modal-overlay')).toHaveClass(/open/);
  });

  test('modal title is populated after opening', async ({ page }) => {
    await page.locator('[data-expand]').first().click();
    await expect(page.locator('#modal-title-text')).not.toBeEmpty();
  });

  test('close button dismisses the modal', async ({ page }) => {
    await page.locator('[data-expand]').first().click();
    await page.locator('#modal-close').click();
    await expect(page.locator('#modal-overlay')).not.toHaveClass(/open/);
  });

  test('clicking modal backdrop closes the modal', async ({ page }) => {
    await page.locator('[data-expand]').first().click();
    await expect(page.locator('#modal-overlay')).toHaveClass(/open/);
    // click top-left corner of the overlay, outside the centered modal content
    await page.locator('#modal-overlay').click({ position: { x: 5, y: 5 } });
    await expect(page.locator('#modal-overlay')).not.toHaveClass(/open/);
  });

  test('opening second topic modal replaces content', async ({ page }) => {
    const buttons = page.locator('[data-expand]');
    await buttons.nth(0).click();
    const firstTitle = await page.locator('#modal-title-text').textContent();
    await page.locator('#modal-close').click();
    await buttons.nth(1).click();
    const secondTitle = await page.locator('#modal-title-text').textContent();
    expect(firstTitle).not.toBe(secondTitle);
  });
});

// ─── Robustness (code review) ────────────────────────────────────────────────

test.describe('robustness', () => {
  test('stylesheet braces balance (htmlhint does not parse CSS)', () => {
    const html = readFileSync('index.html', 'utf8');
    for (const m of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) {
      const css = m[1].replace(/\/\*[\s\S]*?\*\//g, '');
      expect(css.split('{').length).toBe(css.split('}').length);
    }
  });

  test('corrupt saved progress does not break the page', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('cs-roadmap-progress', '{not json'));
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(SPA);
    await page.locator('#shared-nav .links a[href="#roadmap"]').click();
    await expect(page.locator('#pg-roadmap .topic-card')).toHaveCount(11);
    expect(errors).toEqual([]);
  });

  test('roadmap: ticking topics updates the card, the "x / N" count and the bar, and survives a reload', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(SPA + '#roadmap');
    const total = await page.evaluate(() => window.VKCore.Roadmap.TOPICS.length);
    await expect(page.locator('#pg-roadmap .topic-card')).toHaveCount(total);
    await expect(page.locator('#progress-widget')).toBeHidden(); // nothing done yet
    const first = page.locator('#pg-roadmap .topic-card').first();
    await first.locator('input[type=checkbox]').check({ force: true });
    await expect(first).toHaveClass(/completed/);
    await expect(first.locator('.checkmark')).toHaveText('✓');
    await expect(first.locator('.topic-check-label span').last()).toHaveText('done');
    await expect(page.locator('#pw-count')).toHaveText(`1 / ${total}`);
    await expect.poll(() => page.locator('#pw-bar').evaluate(e => parseFloat(e.style.width))).toBeCloseTo(100 / total, 1);
    await page.reload();
    await expect(page.locator('#pg-roadmap .topic-card').first()).toHaveClass(/completed/);
    await expect(page.locator('#pg-roadmap .topic-card').first().locator('input[type=checkbox]')).toBeChecked();
    await expect(page.locator('#pw-count')).toHaveText(`1 / ${total}`);
    await page.locator('#pg-roadmap .topic-card').first().locator('input[type=checkbox]').uncheck({ force: true });
    await expect(page.locator('#progress-widget')).toBeHidden();
    await expect(page.locator('#pg-roadmap .topic-card.completed')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('roadmap: with storage blocked, ticks still update the card and the "x / N" count', async ({ page }) => {
    await blockStorage(page);
    await page.goto(SPA + '#roadmap');
    const boxes = page.locator('#pg-roadmap .topic-card input[type=checkbox]');
    await boxes.nth(0).check({ force: true });
    await boxes.nth(1).check({ force: true });
    await expect(page.locator('#pw-count')).toHaveText(/^2 \/ \d+$/);
    await expect(page.locator('#pg-roadmap .topic-card.completed')).toHaveCount(2);
  });

  test('blocked localStorage does not break the page', async ({ page }) => {
    await blockStorage(page);
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(SPA);
    await page.locator('#shared-nav .links a[href="#projects"]').click();
    await expect(page.locator('#pg-projects')).toHaveClass(/active/);
    expect(errors).toEqual([]);
  });

  test('roadmap modal moves focus in and gives it back', async ({ page }) => {
    await page.goto(SPA);
    await page.locator('#shared-nav .links a[href="#roadmap"]').click();
    const opener = page.locator('#pg-roadmap [data-expand="1"]');
    await opener.click();
    await expect(page.locator('#modal-close')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(opener).toBeFocused();
  });

  test('topic filter buttons expose aria-pressed', async ({ page }) => {
    await page.goto(SPA);
    await page.locator('#shared-nav .links a[href="#roadmap"]').click();
    const core = page.locator('.filter-btn[data-filter="core"]');
    await core.click();
    await expect(core).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.filter-btn[data-filter="all"]')).toHaveAttribute('aria-pressed', 'false');
  });
});

// ─── Final design-system fixes ───────────────────────────────────────────────

test.describe('final fixes', () => {
  test('nav links carry their own hue', async ({ page }) => {
    await page.goto(SPA);
    const hue = (pg) => page.locator(`#shared-nav .links a[href="#${pg}"]`).evaluate(e => getComputedStyle(e.querySelector('svg')).color);
    const colours = await Promise.all(['home', 'projects', 'roadmap', 'about'].map(hue));
    expect(new Set(colours).size).toBe(4);
  });

  test('search pill is an icon until the page scrolls or it gets keyboard focus', async ({ page }) => {
    await page.goto(SPA);
    const box = page.locator('#shared-nav .tbtn.srch');
    expect((await box.boundingBox()).width).toBeLessThanOrEqual(44);
    await box.focus();
    await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); // force :focus-visible
    await expect.poll(async () => (await box.boundingBox()).width).toBeGreaterThan(100); // width eases open over .35s
  });

  test('top-left logo pill expands and collapses smoothly on scroll without rightward snap on scroll-up', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(SPA);
    await settled(page);

    const nav = page.locator('#shared-nav');
    const brand = nav.locator('.brand');
    const name = nav.locator('.nav-logo-name');
    const srch = nav.locator('.tbtn.srch');

    const topBrandW = (await brand.boundingBox()).width;
    expect(topBrandW).toBeGreaterThan(200);
    expect(await name.evaluate(el => el.scrollWidth <= Math.ceil(el.getBoundingClientRect().width))).toBe(true);

    // Scroll down past threshold: brand collapses to logo mark, search pill expands
    await page.evaluate(() => window.scrollTo({ top: 300, behavior: 'instant' }));
    await expect(nav).toHaveClass(/\bscrolled\b/);
    await expect.poll(async () => (await brand.boundingBox()).width).toBeLessThan(65);
    await expect.poll(async () => (await srch.boundingBox()).width).toBeGreaterThan(120);

    // Hysteresis: minor bounce to 60px keeps .scrolled without flapping
    await page.evaluate(() => window.scrollTo({ top: 60, behavior: 'instant' }));
    await page.waitForTimeout(80);
    await expect(nav).toHaveClass(/\bscrolled\b/);

    // Scroll back up to top: search pill must animate max-width (not display:none snap) so brand never jolts right
    const scrolledLeft = (await brand.boundingBox()).x;
    const upTrace = await page.evaluate(() => new Promise(resolve => {
      const navEl = document.getElementById('shared-nav');
      const brandEl = navEl.querySelector('.brand');
      const srchEl = navEl.querySelector('.tbtn.srch');
      let maxLeft = brandEl.getBoundingClientRect().left;
      let sawSrchMaxWAnim = false;
      const t0 = performance.now();
      window.scrollTo({ top: 0, behavior: 'instant' });
      function step(now) {
        maxLeft = Math.max(maxLeft, brandEl.getBoundingClientRect().left);
        if (srchEl.getAnimations().some(a => a.transitionProperty === 'max-width')) sawSrchMaxWAnim = true;
        if (now - t0 < 500) requestAnimationFrame(step);
        else resolve({ maxLeft, sawSrchMaxWAnim });
      }
      requestAnimationFrame(step);
    }));

    expect(upTrace.sawSrchMaxWAnim, 'search pill animates max-width on scroll-up instead of snapping').toBe(true);
    expect(upTrace.maxLeft - scrolledLeft, 'brand pill must not jump rightward on scroll-up').toBeLessThanOrEqual(2);
    await expect(nav).not.toHaveClass(/\bscrolled\b/);
    await expect.poll(async () => (await brand.boundingBox()).width).toBeGreaterThan(200);
    await expect.poll(async () => (await srch.boundingBox()).width).toBeLessThanOrEqual(44);
  });

  test('every home widget label carries a hue (Dice, About and Contact included)', async ({ page }) => {
    await page.goto(SPA);
    const rows = await page.locator('#pg-home .w').evaluateAll(ws => ws.map(w => {
      const l = w.querySelector('.wlbl-row');
      return { label: l ? l.textContent.trim().toLowerCase() : '', color: l ? getComputedStyle(l).color : '', bar: getComputedStyle(w).borderLeftWidth };
    }).filter(r => r.label));
    expect(rows.length).toBeGreaterThanOrEqual(11); // 11 home widgets since "now" + "homelab" became one glass widget
    for (const name of ['dice', 'about', 'contact']) {
      const r = rows.find(x => x.label.includes(name));
      expect(r, name).toBeTruthy();
      expect(r.bar).toBe('1px'); // logo look: Home widgets have a plain 1px outline, no hue bar
      const [, rr, gg, bb] = /rgb\((\d+), (\d+), (\d+)\)/.exec(r.color);
      expect(Math.max(rr, gg, bb) - Math.min(rr, gg, bb), `${name} label is not grey`).toBeGreaterThan(15); // logo look: labels are a soft steel tint, not a saturated hue

    }
  });

  test('home widgets share the flat project-card surface and a 1px outline (no hue bar)', async ({ page }) => {
    await page.goto(SPA);
    const cardBg = await page.locator('#pg-home .pcard').first().evaluate(e => getComputedStyle(e).backgroundColor);
    const bg = await page.locator('#pg-home .w.hue-blue').first().evaluate(e => getComputedStyle(e).backgroundColor);
    expect(bg).toBe(cardBg); // Home tiles share the flat glass surface of .pcard
    // the accent is a 4px left border (not a flat strip), so it follows the rounded corners; the top is a plain 1px outline again
    const bar = await page.locator('#pg-home .w.hue-blue').first().evaluate(e => { const c = getComputedStyle(e); return [c.borderLeftWidth, c.borderLeftColor !== c.borderTopColor, c.borderTopWidth, c.borderTopLeftRadius]; });
    expect(bar[0]).toBe('1px'); // logo look: no hue bar
    expect(bar[2]).toBe('1px');
    expect(parseFloat(bar[3])).toBeGreaterThanOrEqual(20);
  });

  test('home (logo look): no widget carries a hue bar, every edge is the same 1px outline', async ({ page }) => {
    await page.goto(SPA);
    await settled(page);
    const ws = await page.locator('#pg-home .w[class*="hue-"]').evaluateAll(els => els.map(w => { const c = getComputedStyle(w); return { big: w.matches('.s22, .s32, .s41'), never: w.matches('.hue-sand'), left: c.borderLeftWidth, top: c.borderTopWidth, bar: c.borderLeftColor !== c.borderTopColor }; })); // a hue bar = a left edge that differs from the outline
    expect(ws.length).toBeGreaterThanOrEqual(11);
    expect(ws.some(w => w.big)).toBe(true);
    let i = 0;
    for (const w of ws) {
      expect(w.left).toBe('1px'); expect(w.top).toBe('1px');
      expect(w.bar, 'no hue bar with the logo look').toBe(false);
    }
  });

  test('home: a widget without a bar stays without one on hover and click', async ({ page }) => {
    await page.goto(SPA);
    const w = page.locator('#pg-home .w[data-nobar]').first();
    const edge = () => w.evaluate(e => { const c = getComputedStyle(e); return c.borderLeftColor === c.borderTopColor; }); // no bar = left edge is the same outline as the top
    await w.hover();
    await page.waitForTimeout(400); // past the .35s transition
    expect(await edge()).toBe(true);
    await w.click({ position: { x: 20, y: 20 } });
    await page.waitForTimeout(400);
    expect(await edge()).toBe(true);
  });

  // index of each item among its siblings -> does it carry the 4px hue edge?
  const projectBars = page => page.evaluate(() => {
    const bar = e => { const c = getComputedStyle(e); return c.borderLeftWidth === '4px' && c.borderLeftColor !== 'rgba(0, 0, 0, 0)'; };
    const out = {};
    for (const sel of ['.pi', '.cs-stat', '.feat', '.pipe-stage', '.plat']) {
      out[sel] = [...document.querySelectorAll('#pg-projects ' + sel)].map(e => [[...e.parentElement.children].indexOf(e), bar(e)]);
    }
    for (const sel of ['.vis-wrap', '.cs-skills']) out[sel] = [...document.querySelectorAll('#pg-projects ' + sel)].map(e => [0, bar(e)]);
    return out;
  });
  const expectBars = (bars, want) => {
    for (const [sel, rule] of Object.entries(want)) {
      expect(bars[sel].length, sel).toBeGreaterThan(0);
      for (const [i, hasBar] of bars[sel]) expect(hasBar, `${sel} #${i + 1}`).toBe(rule(i));
    }
  };
  const odd = i => i % 2 === 0;            // 1st, 3rd, 5th... (a single row or column)
  const checker = i => i % 4 === 0 || i % 4 === 3; // 2-column grid: 1st, 4th, 5th, 8th... so rows alternate

  test('projects accent bars alternate (desktop): odd items keep the hue edge, the 2-column index is a checkerboard, wide panels have none', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(SPA + '#projects');
    await expect.poll(async () => (await projectBars(page))['.pi'][1][1]).toBe(false);
    expectBars(await projectBars(page), { '.pi': checker, '.cs-stat': odd, '.feat': odd, '.pipe-stage': odd, '.plat': odd, '.vis-wrap': () => false, '.cs-skills': () => false });
  });

  test('projects accent bars alternate (phone): one-column index is odd/even, 2x2 stat tiles are a checkerboard', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto(SPA + '#projects');
    await expect.poll(async () => (await projectBars(page))['.pi'][1][1]).toBe(false);
    expectBars(await projectBars(page), { '.pi': odd, '.cs-stat': checker, '.feat': odd, '.vis-wrap': () => false, '.cs-skills': () => false });
  });

  test('an even project card keeps its text aligned with the odd one and still shows a hue ring on hover', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(SPA);
    await page.locator('#shared-nav .links a[href="#projects"]').click();
    await settled(page);
    const pis = page.locator('#pg-projects .pi');
    const pad = await pis.evaluateAll(els => els.slice(0, 2).map(e => { const c = getComputedStyle(e); return [c.borderLeftWidth, c.paddingLeft]; }));
    expect(pad[1]).toEqual(pad[0]); // same border width + padding, so the text starts at the same offset
    await pis.nth(1).hover();
    await expect.poll(() => pis.nth(1).evaluate(e => getComputedStyle(e).boxShadow)).toContain('0px 0px 0px 1px');
  });

  test('project index cards are free-floating (no glass card)', async ({ page }) => {
    await page.goto(SPA);
    await expect(page.locator('#pg-projects .pi.glass-card')).toHaveCount(0);
  });

  test('roadmap scroll-progress strip is cleared when leaving the roadmap', async ({ page }) => {
    await page.goto(SPA);
    await page.locator('#shared-nav .links a[href="#roadmap"]').click();
    await settled(page);
    await page.evaluate(() => window.scrollTo(0, 1200));
    await expect.poll(() => page.evaluate(() => document.getElementById('progress-bar').style.width)).not.toBe('0px');
    await goToPage(page, 'about');
    await expect.poll(() => page.evaluate(() => Math.round(parseFloat(getComputedStyle(document.getElementById('progress-bar')).width)))).toBe(0); // width eases to 0
  });

  test('about intro has no card wrapper', async ({ page }) => {
    await page.goto(SPA);
    await page.locator('#shared-nav .links a[href="#about"]').click();
    const border = await page.locator('#pg-about .intro').evaluate(e => getComputedStyle(e).borderTopWidth);
    expect(border).toBe('0px');
  });

  test('roadmap topic card opens the topic modal; there is no mind map section', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(SPA);
    await page.locator('#shared-nav .links a[href="#roadmap"]').click();
    await expect(page.locator('#mindmap-root, .mapsec')).toHaveCount(0);
    await page.locator('#pg-roadmap [data-expand]').first().click();
    await expect(page.locator('#modal-overlay')).toHaveClass(/open/);
    await expect(page.locator('#modal-body .tree .node.root')).toBeVisible();
  });
});

// ─── Site search (Ctrl K dialog) ─────────────────────────────────────────────

test.describe('site search', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(SPA);
  });
  const open = async (page) => { await page.keyboard.press('Control+k'); await expect(page.locator('#sxOv')).toBeVisible(); };

  test('pill click and Ctrl K open the dialog; Esc closes it and returns focus', async ({ page }) => {
    await page.locator('#sbtn').click();
    await expect(page.locator('#sxOv')).toBeVisible();
    await expect(page.locator('#sxQ')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('#sxOv')).toBeHidden();
    await expect(page.locator('#sbtn')).toBeFocused();
    await open(page);
    await page.keyboard.press('Control+k');
    await expect(page.locator('#sxOv')).toBeHidden();
  });

  test('empty query lists pages and the index size, with no example-search suggestions', async ({ page }) => {
    await open(page);
    await expect(page.locator('.sx-item')).toHaveCount(4);
    await expect(page.locator('.sx-sug .sx-chip')).toHaveCount(0); // no recents yet in a fresh context, and no canned suggestions
    await expect(page.locator('#sxCount')).toContainText('entries indexed');
  });

  test('ranks, highlights and tolerates a typo', async ({ page }) => {
    await open(page);
    await page.fill('#sxQ', 'c++');
    await expect(page.locator('.sx-item').first().locator('.sx-rt')).toHaveText('Programming Fundamentals');
    await expect(page.locator('.sx-item mark').first()).toBeVisible();
    await page.fill('#sxQ', 'fynance');
    await expect(page.locator('.sx-item .sx-rt', { hasText: 'Finance Buddy' })).toBeVisible();
  });

  test('no-match state, and the page filter narrows results', async ({ page }) => {
    await open(page);
    await page.fill('#sxQ', 'xyzzyq');
    await expect(page.locator('.sx-empty')).toContainText('No match');
    await page.fill('#sxQ', 'pointers');
    await page.locator('.sx-chip[data-f="about"]').click();
    await expect(page.locator('.sx-item')).toHaveCount(0);
    await page.locator('.sx-chip[data-f="roadmap"]').click();
    expect(await page.locator('.sx-item').count()).toBeGreaterThan(0);
  });

  test('arrow keys move the selection; Enter on a topic switches page and opens its modal', async ({ page }) => {
    await open(page);
    await page.fill('#sxQ', 'c++');
    await expect(page.locator('.sx-item').first()).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('.sx-item').nth(1)).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Enter');
    await expect(page.locator('#sxOv')).toBeHidden();
    await expect(page.locator('#pg-roadmap')).toHaveClass(/active/);
    await expect(page.locator('#modal-overlay')).toHaveClass(/open/);
    await expect(page.locator('#modal-body')).toContainText('Programming Fundamentals');
  });

  test('clicking a project result switches page and flashes the case study', async ({ page }) => {
    await open(page);
    await page.fill('#sxQ', 'hermes');
    await page.locator('.sx-item', { hasText: 'Hermes One OAuth Fork' }).click();
    await expect(page.locator('#pg-projects')).toHaveClass(/active/);
    await expect(page.locator('#pg-projects .cs-section.sx-flash')).toHaveCount(1);
  });

  test('the private /me page is never indexed', async ({ page }) => {
    await open(page);
    // the /me gate copy lives only in #pg-me, which is never indexed; the public SPA names no tailnet host at all
    expect(readFileSync('index.html', 'utf8')).not.toContain('ts.net');
    for (const q of ['open it from your bookmarks']) {
      await page.fill('#sxQ', q);
      await expect(page.locator('.sx-item')).toHaveCount(0);
    }
  });

  test('recent searches are remembered, and corrupt storage does not break it', async ({ page }) => {
    await open(page);
    await page.fill('#sxQ', 'darmstadt');
    await page.keyboard.press('Enter');
    await open(page);
    await expect(page.locator('.sx-sug .sx-chip', { hasText: 'darmstadt' })).toHaveCount(1);
    await page.evaluate(() => localStorage.setItem('pf-search-recent', '{not json'));
    await page.keyboard.press('Escape');
    await open(page);
    await expect(page.locator('.sx-item')).toHaveCount(4);
  });
});

// ─── Skill bars ──────────────────────────────────────────────────────────────

test.describe('skill bars', () => {
  test('about skill rows are compact and have no divider lines', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(SPA);
    await page.locator('#shared-nav .links a[href="#about"]').click();
    const rows = page.locator('#pg-about .skill-bar');
    expect(await rows.count()).toBeGreaterThan(0);
    const m = await rows.first().evaluate(e => ({ h: e.getBoundingClientRect().height, line: getComputedStyle(e).borderTopWidth }));
    expect(m.line).toBe('0px');
    expect(m.h).toBeLessThan(34); // was 43px
  });
});

// ─── Pop-up alignment, project titles, free case-study widgets, timeline hues ─

test.describe('pop-up + project polish', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(SPA);
  });
  // hover, then poll: glass makes frames slow in headless software rendering, so the transition can start late
  const hoverTransform = async (page, sel, expected) => {
    const el = page.locator(sel).first();
    await el.scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);
    const bb = await el.boundingBox();
    await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
    await expect.poll(() => el.evaluate(e => getComputedStyle(e).transform), { timeout: 10000 }).toBe(expected);
  };

  test('roadmap full-width timeline bar lifts without scaling', async ({ page }) => {
    await page.locator('#shared-nav .links a[href="#roadmap"]').click();
    await settled(page);
    await hoverTransform(page, '#pg-roadmap .tl-header', 'matrix(1, 0, 0, 1, 0, -3)');
  });

  test('project titles use Space Grotesk, not the display face', async ({ page }) => {
    const home = await page.locator('#pg-home .proj-title').first().evaluate(e => getComputedStyle(e).fontFamily);
    expect(home).toContain('Space Grotesk');
    await page.locator('#shared-nav .links a[href="#projects"]').click();
    const cs = await page.locator('#pg-projects .cs-title').first().evaluate(e => getComputedStyle(e).fontFamily);
    expect(cs).toContain('Space Grotesk');
  });

  test('case studies have no outer card; their widgets float free and pop up', async ({ page }) => {
    await page.locator('#shared-nav .links a[href="#projects"]').click();
    await settled(page);
    const sec = await page.locator('#pg-projects .cs-section').first().evaluate(e => { const c = getComputedStyle(e); return [c.borderTopWidth, c.backgroundColor, c.boxShadow]; });
    expect(sec[0]).toBe('0px');
    expect(sec[1]).toBe('rgba(0, 0, 0, 0)');
    expect(sec[2]).toBe('none');
    const w = await page.locator('#pg-projects .cs-stat').first().evaluate(e => { const c = getComputedStyle(e); return [c.borderTopWidth, c.borderLeftWidth]; });
    expect(w).toEqual(['0px', '4px']);
    await hoverTransform(page, '#pg-projects .cs-stat', 'matrix(1.015, 0, 0, 1.015, 0, -3)');
  });

  test('home timeline icons all carry the one home colour, not neutral white', async ({ page }) => {
    const colors = await page.locator('#pg-home .tl-item .tl-title svg.ico').evaluateAll(els => els.map(e => getComputedStyle(e).color));
    expect(colors.length).toBeGreaterThanOrEqual(5);
    expect(new Set(colors).size).toBe(1);
    expect(colors.some(s => s.includes('255, 255, 255'))).toBe(false);
  });
});

// ─── One accent colour per page ──────────────────────────────────────────────

test.describe('two-tone pages', () => {
  const PAGES = { projects: '--lime', about: '--orange' }; // Home is owned by the logo look (steel and warm), see logo-subtle.spec.js
  for (const theme of ['dark', 'light']) {
    test(`${theme}: every hue token and --acc inside Home, Projects and About resolves to that page's single colour`, async ({ page }) => {
      await presetTheme(page, theme);
      await page.goto(SPA);
      const res = await page.evaluate(({ PAGES }) => {
        const root = getComputedStyle(document.documentElement), out = {};
        for (const [pg, tok] of Object.entries(PAGES)) {
          const cs = getComputedStyle(document.getElementById('pg-' + pg));
          const probe = document.createElement('i'); document.getElementById('pg-' + pg).appendChild(probe);
          const norm = v => { probe.style.color = v; return getComputedStyle(probe).color; };
          const want = norm(root.getPropertyValue(tok).trim());
          out[pg] = ['--blue','--teal','--cyan','--indigo','--purple','--pink','--orange','--lime','--sand','--green','--amber','--acc'].filter(n => norm(cs.getPropertyValue(n).trim()) !== want);
          probe.remove();
        }
        return out;
      }, { PAGES });
      expect(res).toEqual({ projects: [], about: [] });
    });
  }

  test('shared nav: Home sand, Projects lime, About orange, Roadmap neutral grey', async ({ page }) => {
    await page.goto(SPA);
    const icon = n => page.locator(`#shared-nav a[href="#${n}"] svg.i`).evaluate(e => getComputedStyle(e).color);
    const [h, p, r, a] = [await icon('home'), await icon('projects'), await icon('roadmap'), await icon('about')];
    expect(new Set([h, p, r, a]).size).toBe(4);
    expect(r).toBe('rgb(136, 135, 128)'); // #888780
  });
});

// ─── Roadmap sand grey ───────────────────────────────────────────────────────

test.describe('roadmap sand grey', () => {
  for (const theme of ['dark', 'light']) {
    test(`${theme}: roadmap blocks use the sand grey, the month-by-month timeline and career paths keep their colours`, async ({ page }) => {
      await presetTheme(page, theme);
      await page.goto(SPA + '#roadmap');
      await settled(page);
      const r = await page.evaluate(() => {
        const rgb = (el, name) => { const i = document.createElement('i'); i.style.color = getComputedStyle(el).getPropertyValue(name); document.body.appendChild(i); const c = getComputedStyle(i).color; i.remove(); return c; };
        const grey = rgb(document.documentElement, '--c-roadmap');
        const h = id => rgb(document.getElementById(id), '--h');
        const s = document.querySelector('#pg-roadmap section.hue-blue');
        return { grey, overview: h('roadmap'), topics: h('topics'), resources: h('resources'), timeline: h('timeline'), careers: h('careers'), blue: rgb(s, '--blue') };
      });
      expect(r.overview).toBe(r.grey); expect(r.topics).toBe(r.grey); expect(r.resources).toBe(r.grey); expect(r.blue).toBe(r.grey);
      expect(r.timeline).not.toBe(r.grey); expect(r.careers).not.toBe(r.grey);
    });
  }
});

// ─── Home all-projects icons + /me logo ──────────────────────────────────────

test.describe('home project icons and /me logo', () => {
  test('all-projects card icons carry the home colour, not neutral white', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(SPA);
    const colors = await page.locator('#pg-home .pcard .pcard-title svg.ico').evaluateAll(els => els.map(e => getComputedStyle(e).color));
    expect(colors.length).toBe(3);
    expect(new Set(colors).size).toBe(1); // one page colour for every project
    expect(colors.some(s => s.includes('255, 255, 255'))).toBe(false);
  });

  test('/me shows the small logo without a tile or outline, and never pulls the 1.3MB original', async ({ page }) => {
    const reqs = [];
    page.on('request', r => { if (/assets\/logo[^/]*$/.test(r.url())) reqs.push(r.url().split('/').pop()); });
    await page.goto(SPA);
    await goToPage(page, 'me');
    const box = page.locator('#pg-me .me-logo');
    await expect(box.locator('img')).toHaveAttribute('src', 'assets/logo-192.webp');
    const s = await box.evaluate(e => { const c = getComputedStyle(e); return [c.backgroundImage, c.borderTopWidth]; });
    expect(s).toEqual(['none', '0px']);
    await expect.poll(() => box.locator('img').evaluate(i => i.complete && i.naturalWidth)).toBe(192);
    expect(reqs).not.toContain('logo.png');
  });
});

// ─── Roadmap + About: accent bars alternate ──────────────────────────────────

test.describe('roadmap and about accent bars', () => {
  const ROADMAP = ['#pg-roadmap .phase-card', '#pg-roadmap .topic-card', '#pg-roadmap .career-card', '#pg-roadmap .guide-col', '#pg-roadmap .resource-item'];
  const ABOUT = ['#pg-about .skill-group', '#pg-about .int-card'];

  // For every group of visible cards: count them, count the ones with a 4px hue edge, and list any two neighbours (next to each
  // other in a row or in a column) that share a bar state. A checkerboard has no such pair.
  const alternation = (page, selectors) => page.evaluate(sels => {
    const hasBar = e => { const c = getComputedStyle(e); return c.borderLeftWidth === '4px' && c.borderLeftColor !== 'rgba(0, 0, 0, 0)'; };
    const res = { cards: 0, barred: 0, clashes: [] };
    for (const sel of sels) {
      for (const parent of new Set([...document.querySelectorAll(sel)].map(e => e.parentElement))) {
        const items = [...parent.children].filter(e => e.matches(sel) && e.offsetParent !== null);
        res.cards += items.length;
        res.barred += items.filter(hasBar).length;
        for (const a of items) for (const b of items) {
          if (a === b) continue;
          const sameRow = Math.abs(a.offsetTop - b.offsetTop) <= 4, sameCol = Math.abs(a.offsetLeft - b.offsetLeft) <= 4;
          if (sameRow === sameCol) continue;
          const lo = (p, q) => Math.min(p, q) + 4, hi = (p, q) => Math.max(p, q) - 4;
          const between = items.some(c => c !== a && c !== b && (sameRow
            ? Math.abs(c.offsetTop - a.offsetTop) <= 4 && c.offsetLeft > lo(a.offsetLeft, b.offsetLeft) && c.offsetLeft < hi(a.offsetLeft, b.offsetLeft)
            : Math.abs(c.offsetLeft - a.offsetLeft) <= 4 && c.offsetTop > lo(a.offsetTop, b.offsetTop) && c.offsetTop < hi(a.offsetTop, b.offsetTop)));
          if (!between && hasBar(a) === hasBar(b)) res.clashes.push(`${sel}: "${a.textContent.trim().slice(0, 16)}" next to "${b.textContent.trim().slice(0, 16)}"`);
        }
      }
    }
    return res;
  }, selectors);

  const settledCards = async (page, selectors) => {
    await expect.poll(async () => { const r = await alternation(page, selectors); return r.cards > 0 && (r.cards === 1 || r.barred < r.cards) ? r.clashes.length : -1; }, { timeout: 8000 }).toBe(0); // -1 = not balanced yet (everything still barred)
    return alternation(page, selectors);
  };

  for (const width of [1280, 860, 390]) {
    test(`roadmap: no two neighbouring cards share a bar state at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(SPA);
      await goToPage(page, 'roadmap');
      const r = await settledCards(page, ROADMAP);
      expect(r.cards).toBeGreaterThan(30);
      expect(r.barred).toBeGreaterThan(10); // not everything stripped either
    });

    test(`about: no two neighbouring cards share a bar state at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(SPA);
      await goToPage(page, 'about');
      const r = await settledCards(page, ABOUT);
      expect(r.cards).toBe(8);
      expect(r.barred).toBe(4);
    });
  }

  test('roadmap phase and career cards carry the hue on the left edge, not the top', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(SPA);
    await goToPage(page, 'roadmap');
    for (const sel of ['#pg-roadmap .phase-card', '#pg-roadmap .career-card']) {
      const edges = await page.locator(sel).evaluateAll(els => els.map(e => { const c = getComputedStyle(e); return [c.borderLeftWidth, c.borderTopWidth]; }));
      expect(edges.length, sel).toBeGreaterThan(0);
      for (const e of edges) expect(e, sel).toEqual(['4px', '1px']);
    }
  });

  test('the topic filter keeps the visible cards alternating, and "all" restores the pattern', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(SPA);
    await goToPage(page, 'roadmap');
    await settledCards(page, ['#pg-roadmap .topic-card']);
    const filters = await page.locator('.filter-btn').evaluateAll(bs => bs.map(b => b.dataset.filter));
    expect(filters.length).toBeGreaterThan(2);
    for (const f of filters.filter(x => x !== 'all')) {
      await page.locator(`.filter-btn[data-filter="${f}"]`).click();
      const r = await settledCards(page, ['#pg-roadmap .topic-card']);
      expect(r.cards, `filter ${f}`).toBeGreaterThan(0);
      expect(r.cards, `filter ${f}`).toBeLessThan(11);
      expect(r.barred, `filter ${f}: the first visible card keeps its bar`).toBeGreaterThan(0);
    }
    await page.locator('.filter-btn[data-filter="all"]').click();
    expect((await settledCards(page, ['#pg-roadmap .topic-card'])).cards).toBe(11);
  });

  test('resizing from desktop to phone re-balances the bars', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(SPA);
    await goToPage(page, 'roadmap');
    await settledCards(page, ROADMAP);
    await page.setViewportSize({ width: 390, height: 900 });
    await settledCards(page, ROADMAP);
  });

  test('a card grid that changes size on its own (no window resize) is re-balanced, including the JS-rendered grids', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(SPA);
    await goToPage(page, 'roadmap');
    await settledCards(page, ['#pg-roadmap .career-card', '#pg-roadmap .topic-card']);
    const cols = () => page.evaluate(() => new Set([...document.querySelectorAll('#pg-roadmap .career-card')].map(e => e.offsetLeft)).size);
    expect(await cols()).toBeGreaterThan(1);
    // the careers and topics grids are rendered by JS after the observer is created. Narrowing them to 2 columns needs a different
    // pattern (going 3 -> 1 column would keep the old one valid by luck, since an odd column count flattens to plain alternation)
    await page.addStyleTag({ content: '#pg-roadmap .careers-grid, #pg-roadmap .topics-grid { width: 640px !important; }' });
    await expect.poll(cols).toBe(2);
    await settledCards(page, ['#pg-roadmap .career-card', '#pg-roadmap .topic-card']);
  });

  test('a page that is hidden keeps its bar pattern while the window resizes', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(SPA);
    await goToPage(page, 'about');
    await settledCards(page, ABOUT);
    await goToPage(page, 'home');
    await page.setViewportSize({ width: 1100, height: 900 }); // triggers a rebalance pass while About is display:none
    await page.waitForTimeout(300);
    const kept = await page.evaluate(() => document.querySelectorAll('#pg-about [data-nobar]').length);
    expect(kept, 'tags are not cleared while the page is hidden').toBe(4);
  });
});

// ─── Roadmap nav on phones + card surfaces ───────────────────────────────────

test.describe('roadmap nav on phones and card surfaces', () => {
  const navBox = async page => {
    await goToPage(page, 'roadmap');
    await expect(page.locator('#roadmap-internal-nav')).toHaveClass(/nav-visible/);
    await expect.poll(async () => (await page.locator('#roadmap-internal-nav').boundingBox()).width, { message: 'nav finished scaling in' }).toBeGreaterThan(100);
    await settled(page); // the page and the pill ease in; a fixed sleep was too short on a loaded CI runner
    return page.locator('#roadmap-internal-nav').boundingBox();
  };

  for (const width of [320, 360, 390, 430, 559]) {
    test(`phone ${width}px: the nav is an icons-only pill in the topbar row, between the brand and the tools`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(SPA);
      const nav = await navBox(page);
      const brand = await page.locator('#shared-nav .brand').boundingBox();
      const tools = await page.locator('#shared-nav .tools').boundingBox();
      expect(nav.y).toBeGreaterThanOrEqual(8);
      expect(nav.y + nav.height).toBeLessThan(80); // in the topbar row, not at the bottom
      expect(nav.x, 'clears the brand pill').toBeGreaterThanOrEqual(brand.x + brand.width);
      expect(nav.x + nav.width, 'clears the tools pill').toBeLessThanOrEqual(tools.x);
      const links = await page.locator('#roadmap-internal-nav .nav-links a').evaluateAll(as => as.map(a => { const r = a.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), a.getAttribute('aria-label'), getComputedStyle(a.querySelector('span')).display]; }));
      expect(links.map(l => l[2])).toEqual(['overview', 'topics', 'careers', 'resources']);
      for (const [w, h, , span] of links) { expect(w).toBeGreaterThanOrEqual(30); expect(h).toBeGreaterThanOrEqual(30); expect(span).toBe('none'); }
      const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      try {
        await expect.poll(overflow, { message: 'no horizontal overflow' }).toBe(0);
      } catch (err) {
        // CI-only failure: name the culprits so the next red run says what overflows instead of just that it does.
        const detail = await page.evaluate(() => ({
          over: document.documentElement.scrollWidth - document.documentElement.clientWidth, vw: innerWidth,
          fonts: [...document.fonts].filter(f => f.status !== 'unloaded').map(f => `${f.family}:${f.status}`),
          // hide each element in turn: the ones whose removal ends the overflow own it (pseudo-elements included)
          culprits: (() => {
            const full = document.documentElement.scrollWidth, hit = [];
            for (const e of document.querySelectorAll('body *')) {
              const was = e.style.display; e.style.display = 'none';
              if (document.documentElement.scrollWidth < full) { const cs = getComputedStyle(e); hit.push(`${e.tagName}#${e.id}.${String(e.className).slice(0, 30)} pos=${cs.position} tf=${cs.transform.slice(0, 30)}`); }
              e.style.display = was;
            }
            return [...hit.slice(0, 3), ...hit.slice(-4)];
          })(),
        }));
        throw new Error(`${err.message}\n${JSON.stringify(detail)}`);
      }
    });
  }

  test('the root clips sideways overflow and the body is not a scroll container, so the sticky topbar still sticks', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(SPA);
    const [html, body] = await page.evaluate(() => [getComputedStyle(document.documentElement).overflowX, getComputedStyle(document.body)].map((v, i) => i ? v.overflowX + '/' + v.overflowY : v));
    expect(html).toBe('hidden');
    expect(body).toBe('clip/visible');
    await page.evaluate(() => window.scrollTo(0, 600));
    await expect.poll(() => page.evaluate(() => Math.round(document.querySelector('#shared-nav').getBoundingClientRect().top))).toBeLessThanOrEqual(20);
  });

  test('between 560px and 1000px the labelled nav stays a bottom pill (it does not fit the topbar slot)', async ({ page }) => {
    for (const width of [560, 860]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(SPA);
      const nav = await navBox(page);
      expect(nav.y, `${width}px`).toBeGreaterThan(600);
    }
  });

  test('desktop keeps the labelled nav at the top', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(SPA);
    const nav = await navBox(page);
    expect(nav.y).toBeLessThan(40);
    expect(nav.width).toBeGreaterThan(400);
  });

  for (const theme of ['dark', 'light']) {
    test(`${theme}: getting-started, topic, resource, mind-map, skill-group and interest cards use the same surface as the other widgets`, async ({ page }) => {
      await presetTheme(page, theme);
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(SPA);
      const bg = sel => page.locator(sel).first().evaluate(e => getComputedStyle(e).backgroundColor);
      const widget = await bg('#pg-roadmap .guide-col'); // Home widgets are glass with the logo look; roadmap and about cards still share one surface
      await goToPage(page, 'roadmap');
      for (const sel of ['.guide-col', '.topic-card', '.resource-item', '.career-card']) expect(await bg(`#pg-roadmap ${sel}`), `roadmap ${sel}`).toBe(widget);
      await goToPage(page, 'about');
      for (const sel of ['.int-card', '.skill-group']) expect(await bg(`#pg-about ${sel}`), `about ${sel}`).toBe(widget);
    });
  }

  for (const width of [320, 390, 559]) {
    test(`phone ${width}px: the roadmap title starts at the same height as on Projects and About`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(SPA);
      const top = async pg => {
        await goToPage(page, pg);
        await settled(page);
        return Math.round((await page.locator(`#pg-${pg} .ph-label`).boundingBox()).y);
      };
      const projects = await top('projects');
      expect(await top('about')).toBe(projects);
      expect(await top('roadmap')).toBe(projects); // was 76px lower: the header sits inside <main>, which already adds 76px
    });
  }

  test('a topic card is a glass surface and keeps it on hover (no solid fill swap)', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(SPA);
    await goToPage(page, 'roadmap');
    const card = page.locator('#pg-roadmap .topic-card').first();
    await card.scrollIntoViewIfNeeded();
    const token = name => page.evaluate(n => { const d = document.createElement('div'); d.style.background = `var(${n})`; document.body.append(d); const c = getComputedStyle(d).backgroundColor; d.remove(); return c; }, name);
    const bg = () => card.evaluate(e => getComputedStyle(e).backgroundColor);
    expect(await bg()).toBe(await token('--gl-fill'));
    await card.hover();
    await page.waitForTimeout(450);
    expect(await bg()).toBe(await token('--gl-fill'));
    expect(await card.evaluate(e => getComputedStyle(e).backdropFilter)).toMatch(/blur\(/);
  });
});

test.describe('roadmap hero has no dead space', () => {
  for (const [width, height] of [[390, 844], [768, 1024], [1280, 800]]) {
    test(`${width}px: the overview heading follows the hero buttons without a viewport-tall gap`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto(SPA);
      await goToPage(page, 'roadmap');
      await settled(page);
      const hero = await page.locator('#pg-roadmap .hero').boundingBox();
      const buttons = await page.locator('#pg-roadmap .hero-cta').boundingBox();
      const heading = await page.locator('#roadmap-heading').boundingBox();
      expect(hero.height).toBeLessThan(height * 0.5); // was min-height 75-80vh on phones and tablets
      expect(heading.y - (buttons.y + buttons.height)).toBeLessThan(160);
    });
  }
});

// ─── Review fixes: modal focus, headers, link hygiene ────────────────────────

test.describe('review fixes', () => {
  test('closed topic modal is inert (out of the tab order); open modal is reachable and traps Tab both ways', async ({ page }) => {
    await page.goto(SPA);
    const inert = () => page.locator('#modal-overlay').evaluate(e => e.inert);
    expect(await inert()).toBe(true);
    await page.evaluate(() => document.getElementById('modal-close').focus());
    expect(await page.evaluate(() => document.activeElement.id)).not.toBe('modal-close');
    await goToPage(page, 'roadmap');
    await settled(page);
    await page.locator('#pg-roadmap .topic-card [data-expand]').first().click();
    expect(await inert()).toBe(false);
    // Regression: forward Tab when focus wandered onto backdrop wraps back inside #modal-content
    await page.evaluate(() => { document.getElementById('themeBtn')?.focus(); });
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.getElementById('modal-content').contains(document.activeElement))).toBe(true);
    await page.locator('#modal-close').click();
    expect(await inert()).toBe(true);
  });

  test('project index cards open Projects and scroll to the case study without touching the URL hash', async ({ page }) => {
    await page.goto(SPA + '#home');
    await goToPage(page, 'projects'); // like "view all" or a search jump: the page changes, the hash stays
    const before = await page.evaluate(() => history.length);
    await page.locator('a.pi[data-scroll="finance-buddy"]').click();
    await expect(page.locator('#pg-projects')).toHaveClass(/active/);
    expect(await page.evaluate(() => location.hash)).toBe('#home');
    expect(await page.evaluate(() => history.length)).toBe(before);
  });

  test('nav links keep the URL on the visible page: Back, Forward and reload follow it', async ({ page }) => {
    await page.goto(SPA); // lands with no hash
    await page.locator('#shared-nav .links a[data-nav="projects"]').click();
    await expect(page.locator('#pg-projects')).toHaveClass(/active/);
    expect(await page.evaluate(() => location.hash)).toBe('#projects');
    await page.locator('#shared-nav .links a[data-nav="about"]').click();
    await expect(page.locator('#pg-about')).toHaveClass(/active/);
    expect(await page.evaluate(() => location.hash)).toBe('#about');

    await page.goBack(); // About -> Projects
    await expect(page.locator('#pg-projects')).toHaveClass(/active/);
    await page.goBack(); // Projects -> the entry with no hash = Home
    await expect(page.locator('#pg-home')).toHaveClass(/active/);
    await page.goForward();
    await expect(page.locator('#pg-projects')).toHaveClass(/active/);

    await page.reload(); // reload stays on the page the URL names
    await expect(page.locator('#pg-projects')).toHaveClass(/active/);
  });

  test('the Roadmap nav link uses the darker grey in light theme (AA contrast)', async ({ page }) => {
    await page.goto(SPA);
    const hue = () => page.evaluate(() => getComputedStyle(document.querySelector('#shared-nav a.hue-grey')).getPropertyValue('--h').trim());
    expect(await hue()).toBe('#888780');
    await page.evaluate(() => document.documentElement.classList.add('light'));
    expect(await hue()).toBe('#66655F');
  });

  test('every target=_blank link has rel noopener noreferrer, and no javascript: hrefs remain', () => {
    const html = readFileSync('index.html', 'utf8');
    const blank = html.match(/<a\b[^>]*target="_blank"[^>]*>/g) || [];
    expect(blank.length).toBeGreaterThan(0);
    expect(blank.filter(a => !/rel="[^"]*noopener[^"]*noreferrer/.test(a))).toEqual([]);
    expect(html).not.toMatch(/href="javascript:/);
  });

  test('vercel.json sends the security headers; private files are excluded from Vercel and Pages', () => {
    const keys = JSON.parse(readFileSync('vercel.json', 'utf8')).headers.flatMap(h => h.headers.map(x => x.key));
    expect(keys).toEqual(expect.arrayContaining(['Content-Security-Policy', 'X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy', 'Strict-Transport-Security', 'Cross-Origin-Opener-Policy']));
    const ignore = readFileSync('.vercelignore', 'utf8');
    const pages = readFileSync('.github/workflows/pages.yml', 'utf8');
    for (const p of ['tasks', 'homelab-configs', 'CLAUDE.md', 'AGENTS.md', 'README.md', 'package.json', 'openwiki', 'assets/new-logos', '.gitignore', '.htmlhintrc', '.agents', 'skills-lock.json', 'prototypes/me', 'AGENTS-WORKFLOW.md', '.env', 'test-results', 'playwright-report', 'node_modules', 'prototypes/node_modules', '.vercel']) expect(ignore).toContain('/' + p);
    expect(pages).toContain('.vercelignore'); // Pages deletes exactly what .vercelignore lists
    expect(readFileSync('vercel.json', 'utf8')).toContain("frame-ancestors 'none'");
  });
});

test.describe('glassmorphism', () => {
  const OUTER = {
    home: '#pg-home .w',
    projects: '#pg-projects .pi',
    roadmap: '#pg-roadmap .phase-card',
    about: '#pg-about .edu-card',
  };
  for (const [pg, sel] of Object.entries(OUTER)) {
    test(`outer cards blur their backdrop on ${pg}`, async ({ page }) => {
      await page.goto(SPA + '#' + pg);
      await settled(page);
      const f = await page.locator(sel).first().evaluate(e => getComputedStyle(e).backdropFilter);
      expect(f).toMatch(/blur\(\d+px\)/);
    });
  }

  test('the /me card and the open search window are glass too', async ({ page }) => {
    await page.goto(SPA);
    await goToPage(page, 'me');
    await settled(page);
    expect(await page.locator('#pg-me .me-card').evaluate(e => getComputedStyle(e).backdropFilter)).toMatch(/blur\(\d+px\)/);
    await page.keyboard.press('Control+k');
    await expect(page.locator('#sxOv')).toBeVisible();
    expect(await page.locator('.sx-panel').evaluate(e => getComputedStyle(e).backdropFilter)).toMatch(/blur\(\d+px\)/);
  });

  test('search window: no "Try a search" hint; results, headings and page filters wear their own page colour', async ({ page }) => {
    await page.goto(SPA + '#projects');
    await settled(page);
    await page.keyboard.press('Control+k');
    await expect(page.locator('#sxOv')).toBeVisible();
    await expect(page.locator('#sxOv')).not.toContainText('Try a search');
    await page.fill('#sxQ', 'fin');
    await expect(page.locator('.sx-item').first()).toBeVisible();
    const colour = async (sel, v) => [await page.locator(sel).first().evaluate(e => getComputedStyle(e).color), await resolveColour(page, `var(${v})`)];
    for (const [pg, tok] of [['projects', '--c-projects'], ['roadmap', '--c-roadmap']]) {
      const [got, want] = await colour(`.sx-item[data-pg="${pg}"] .sx-ri`, tok);
      expect(got, `result icon for ${pg}`).toBe(want);
      const [g2, w2] = await colour(`.sx-grp[data-pg="${pg}"]`, tok);
      expect(g2, `group heading for ${pg}`).toBe(w2);
    }
    const [gc, wc] = await colour('.sx-chip[data-pg="about"]', '--w80'); // unpressed chips stay neutral
    expect(gc).toBe(wc);
    const [ic, iw] = await colour('.sx-in > svg', '--c-projects'); // the input icon follows the page you are on
    expect(ic).toBe(iw);
  });

  test('roadmap top bar: every icon, Careers included, is the sand grey', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(SPA + '#roadmap');
    await settled(page);
    const cols = await page.evaluate(() => [...document.querySelectorAll('#roadmap-internal-nav .nav-links a')].map(a => { const i = a.querySelector('svg'); return getComputedStyle(i).color; }));
    expect(cols.length).toBe(4);
    expect(new Set(cols).size).toBe(1);
  });

  test('#gl-bg is a direct child of body, outside every .page', async ({ page }) => {
    await page.goto(SPA);
    const r = await page.evaluate(() => {
      const bg = document.getElementById('gl-bg');
      return { direct: bg.parentElement === document.body, inPage: !!bg.closest('.page'), pages: document.querySelectorAll('.page #gl-bg').length };
    });
    expect(r).toEqual({ direct: true, inPage: false, pages: 0 });
  });
});
