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

test.describe('appearance: one writer for theme and glass', () => {
  const metaColours = page => page.evaluate(() => [...document.querySelectorAll('meta[name="theme-color"]')].map(m => m.content));

  test('the theme button flips the class, the meta colours and the icon, and a reload keeps it', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(SPA + '#home');
    await expect(page.locator('html')).not.toHaveClass(/\blight\b/);
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveClass(/\blight\b/);
    expect(await metaColours(page)).toEqual(['#ECECEC', '#ECECEC']);
    await expect(page.locator('#theme-ico')).toHaveAttribute('href', '#ic-sun');
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/\blight\b/);
    expect(await metaColours(page)).toEqual(['#ECECEC', '#ECECEC']);
    await expect(page.locator('#theme-ico')).toHaveAttribute('href', '#ic-sun');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).not.toHaveClass(/\blight\b/);
    expect(await metaColours(page)).toEqual(['#1B1C1D', '#1B1C1D']);
    expect(errors).toEqual([]);
  });

  test('with storage blocked the theme and glass still change', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }));
    await page.goto(SPA + '#home');
    await page.locator('#themeBtn').click();
    await expect(page.locator('html')).toHaveClass(/\blight\b/);
    await page.locator('#home-glass button[data-key="gls"][data-val="strong"]').click();
    await page.locator('#home-glass button[data-key="glb"][data-val="plain"]').click();
    expect(await attrs(page)).toEqual(['on', 'strong', 'plain']);
  });
});

test.describe('glass widget: layout, fallbacks, readability', () => {
  const URL = '/prototypes/portfolio-combined.html#home';
  const preset = (page, v) => page.addInitScript(x => localStorage.setItem('vk-glass', JSON.stringify(x)), v);

  test('phone rows are full: Blocks and Pong share a row, no horizontal scroll', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(URL); await page.waitForTimeout(800);
    const r = await page.evaluate(() => {
      const top = t => [...document.querySelectorAll('#pg-home .w')].find(w => (w.querySelector('.wlbl-row')?.textContent || '').trim().toLowerCase().startsWith(t)).offsetTop;
      return { skills: top('blocks'), stack: top('pong'), over: document.documentElement.scrollWidth > innerWidth };
    });
    expect(r.stack).toBe(r.skills);
    expect(r.over).toBe(false);
  });

  for (const w of [1440, 1000, 800, 390, 360]) {
    test(`fits: every button lies inside the widget at ${w}px`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 900 });
      await page.goto(URL); await page.waitForTimeout(800);
      const bad = await page.evaluate(() => { const b = document.getElementById('home-glass').getBoundingClientRect(); return [...document.querySelectorAll('#home-glass button')].filter(x => { const r = x.getBoundingClientRect(); return r.left < b.left - 1 || r.right > b.right + 1 || r.top < b.top - 1 || r.bottom > b.bottom + 1; }).length; });
      expect(bad).toBe(0);
    });
  }

  for (const [w, min] of [[1440, 26], [800, 26], [390, 32]]) {
    test(`touch size: buttons are at least ${min}px tall at ${w}px`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 900 });
      await page.goto(URL); await page.waitForTimeout(800);
      const hs = await page.evaluate(() => [...document.querySelectorAll('#home-glass button')].map(b => b.offsetHeight));
      expect(Math.min(...hs)).toBeGreaterThanOrEqual(min);
    });
  }

  for (const saved of [null, { gl: 'on', gls: 'strong', glb: 'glow' }]) {
    test(`reduced transparency: no blur, buttons disabled, note shown (${saved ? 'saved strong' : 'defaults'})`, async ({ page }) => {
      if (saved) await preset(page, saved);
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }] });
      await page.goto(URL); await page.waitForTimeout(800);
      expect(await page.locator('#pg-home .w').first().evaluate(e => getComputedStyle(e).backdropFilter)).not.toMatch(/blur\([1-9]/);
      expect(await page.locator('#home-glass button:disabled').count()).toBe(8);
      await expect(page.locator('#home-glass .gx-na')).toBeVisible();
    });
  }

  test('theme keeps the choice: strong survives two toggles; off stays flat on the theme surface', async ({ page }) => {
    await preset(page, { gl: 'on', gls: 'strong', glb: 'glow' });
    await page.goto(URL); await page.waitForTimeout(800);
    const blur = () => page.locator('#pg-home .w').first().evaluate(e => getComputedStyle(e).backdropFilter);
    const toggle = async () => { await page.evaluate(() => document.documentElement.classList.toggle('light')); await page.waitForTimeout(300); };
    await toggle(); expect(await blur()).toContain('blur(28px)');
    await toggle(); expect(await blur()).toContain('blur(28px)');
    expect(await page.evaluate(() => document.documentElement.dataset.gls)).toBe('strong');
    await page.click('#home-glass button[data-key="gl"][data-val="off"]');
    await toggle();
    expect(await blur()).not.toMatch(/blur\([1-9]/);
    const [bg, want] = await page.evaluate(() => { const p = document.createElement('i'); p.style.background = 'var(--bg2)'; document.body.append(p); const w = getComputedStyle(p).backgroundColor; p.remove(); return [getComputedStyle(document.querySelector('#pg-home .w')).backgroundColor, w]; });
    expect(bg).toBe(want);
  });
});

// Readability is measured on rendered pixels, not tokens: glass lets the glow through, so the same text colour can pass on
// one background and fail on another. Text is made transparent, the page is screenshotted, and the worst background pixel
// under each visible text box (10th/90th luminance percentile) is compared with the text colour.
test.describe('glass widget: readable on every combination', () => {
  for (const theme of ['dark', 'light']) for (const gls of ['light', 'medium', 'strong']) for (const glb of ['glow', 'shapes', 'plain']) {
    test(`${theme} / ${gls} / ${glb}: no visible home text below 4.5:1`, async ({ page }) => {
      await page.addInitScript(([t, v]) => { localStorage.setItem('vk-theme', t); localStorage.setItem('vk-glass', JSON.stringify(v)); }, [theme, { gl: 'on', gls, glb }]);
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/prototypes/portfolio-combined.html#home'); await page.waitForTimeout(1400);
      const items = await page.evaluate(() => {
        const out = [], seen = new Set(), w = document.createTreeWalker(document.getElementById('pg-home'), NodeFilter.SHOW_TEXT);
        while (w.nextNode()) { const t = w.currentNode; if (!t.textContent.trim()) continue; const e = t.parentElement; if (seen.has(e)) continue; seen.add(e);
          const r = document.createRange(); r.selectNodeContents(t); const b = r.getBoundingClientRect();
          if (b.width < 3 || b.height < 3 || b.top < 0 || b.bottom > innerHeight) continue;
          const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') continue; let gt = false; for (let x = e; x && x !== document.body; x = x.parentElement) { const k = getComputedStyle(x); if ((k.webkitBackgroundClip || k.backgroundClip) === 'text') { gt = true; break; } } if (gt) continue; // gradient text (the home name) is covered by logo-subtle.spec.js
          let op = 1; for (let x = e; x && x !== document.body; x = x.parentElement) op *= +getComputedStyle(x).opacity; if (op < .05) continue;
          out.push({ x: b.left, y: b.top, w: b.width, h: b.height, color: cs.color, op, fs: parseFloat(cs.fontSize), fw: +cs.fontWeight, txt: t.textContent.trim().slice(0, 20) }); }
        return out; });
      const st = await page.addStyleTag({ content: '*{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important}' });
      await page.waitForTimeout(150);
      const png = (await page.screenshot()).toString('base64'); await st.evaluate(e => e.remove());
      const bad = await page.evaluate(async ({ png, items, theme }) => {
        const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
        const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
        const lum = ([r, gg, b]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(gg) + .0722 * f(b); };
        return items.flatMap(it => {
          const d = g.getImageData(Math.max(0, Math.floor(it.x)), Math.max(0, Math.floor(it.y)), Math.max(1, Math.ceil(it.w)), Math.max(1, Math.ceil(it.h))).data;
          const ls = []; for (let i = 0; i < d.length; i += 12) ls.push([lum([d[i], d[i + 1], d[i + 2]]), [d[i], d[i + 1], d[i + 2]]]);
          ls.sort((a, b) => a[0] - b[0]); const pick = ls[Math.min(ls.length - 1, Math.floor(ls.length * (theme === 'dark' ? .9 : .1)))][1];
          const m = it.color.match(/[\d.]+/g).map(Number), fa = (m[3] ?? 1) * it.op, fg = [0, 1, 2].map(i => m[i] * fa + pick[i] * (1 - fa));
          const l1 = lum(fg), l2 = lum(pick), r = (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05), large = it.fs >= 24 || (it.fs >= 18.66 && it.fw >= 700);
          return r < (large ? 3 : 4.5) ? [it.txt + ' ' + r.toFixed(2)] : []; }); }, { png, items, theme });
      expect(bad, bad.join(' | ')).toEqual([]);
    });
  }
});
