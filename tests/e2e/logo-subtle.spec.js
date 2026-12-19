// @ts-check
import { test, expect } from '@playwright/test';
import { SPA, goToPage, blockStorage, presetTheme, settled } from './support.js';

async function open(page) {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(SPA);
  await expect(page.locator('#pg-home')).toHaveClass(/active/);
  await settled(page); // the page has eased in
  return errors;
}
const prop = (page, name) => page.evaluate(n => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), name);
// Sound is observed through a recording synth the page is told to use (window.VKSynth), not through
// hooks inside the production code.
const recordSounds = page => page.addInitScript(() => {
  window.__played = [];
  window.VKSynth = { ready: () => true, unlock() {}, play(name) { window.__played.push(name); } };
});
const sfxLog = page => page.evaluate(() => window.__played.slice());
const fab = page => page.locator('.sfx-fab');

test.describe('logo look (subtle)', () => {
  test('the look is on, with no left colour bars', async ({ page }) => {
    const errors = await open(page);
    await expect(page.locator('html')).not.toHaveClass(/\blg\b/); // always on: no flag class, the look is plain html:root styling
    expect(await prop(page, '--k')).toBe('.36');
    expect(await prop(page, '--lg-warm')).toBe('#F2D2AE');
    await expect(page.locator('#pz-tet')).toHaveCSS('border-left-width', '1px');
    expect(errors).toEqual([]);
  });

  test('the home name is gradient text but keeps a legible colour for contrast checks', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page);
    const name = page.locator('#home-identity .hn-name > div');
    const read = prop => name.evaluateAll((els, p) => els.map(e => getComputedStyle(e)[p]), prop);
    for (const g of await read('backgroundImage')) expect(g).toContain('linear-gradient');
    for (const c of await read('color')) expect(c).toBe('rgb(234, 241, 248)');
    await page.evaluate(() => document.documentElement.classList.add('light'));
    for (const c of await read('color')) expect(c).toBe('rgb(20, 32, 44)');
  });

  test('light theme switches to the darker blue and brown', async ({ page }) => {
    await open(page);
    await page.evaluate(() => document.documentElement.classList.add('light'));
    expect(await prop(page, '--lg-steel')).toBe('#4E6F8E');
    expect(await prop(page, '--lg-warm')).toBe('#8C5E30');
  });

  test('the two background pills glide with scroll, and stay still under reduced motion', async ({ page, browser }) => {
    const pillTransform = p => p.evaluate(() => getComputedStyle(document.querySelector('#gl-bg i')).transform);
    await open(page);
    const before = await pillTransform(page);
    await page.evaluate(() => window.scrollTo(0, 600));
    await expect.poll(() => pillTransform(page)).not.toBe(before);
    const calm = await browser.newContext({ reducedMotion: 'reduce' });
    const p2 = await calm.newPage();
    await p2.goto(SPA);
    await p2.waitForTimeout(700);
    const still = await pillTransform(p2);
    await p2.evaluate(() => window.scrollTo(0, 600));
    await p2.waitForTimeout(500);
    expect(await pillTransform(p2)).toBe(still);
    await calm.close();
  });

  test('without scroll-driven animations the JS fallback glides the pills from the same CSS factors', async ({ page }) => {
    await page.addInitScript(() => {
      const supports = CSS.supports.bind(CSS);
      CSS.supports = (...a) => (String(a[0]).includes('animation-timeline') ? false : supports(...a));
    });
    await open(page);
    const dy = () => page.evaluate(() => [...document.querySelectorAll('#gl-bg i')].slice(0, 2).map(p => parseFloat(p.style.getPropertyValue('--dy'))));
    await page.evaluate(() => window.scrollTo(0, 600));
    await expect.poll(dy).toEqual([-.07 * 600, -.13 * 600].map(v => Number(v.toFixed(1))));
  });

  test('scrolling repaints no tile: tile styles are not written while scrolling, and no fixed-attachment body background', async ({ page }) => {
    await open(page);
    await page.waitForTimeout(1500); // delayed scroll-pill pass at 900ms is done, even under parallel load
    await page.evaluate(() => {
      window.__writes = 0;
      window.__rnWrites = 0;
      const mo = new MutationObserver(l => { window.__writes += l.length; });
      document.querySelectorAll('#pg-home .grid > *').forEach(e => mo.observe(e, { attributes: true, attributeFilter: ['style'] }));
      const rn = document.getElementById('roadmap-internal-nav');
      if (rn) new MutationObserver(l => { window.__rnWrites += l.length; }).observe(rn, { attributes: true, attributeFilter: ['style'] });
    });
    for (let y = 0; y <= 1800; y += 100) { await page.evaluate(v => window.scrollTo(0, v), y); await page.waitForTimeout(20); }
    expect(await page.evaluate(() => window.__writes)).toBe(0);
    expect(await page.evaluate(() => window.__rnWrites)).toBe(0);
    await expect(page.locator('body')).not.toHaveCSS('background-attachment', 'fixed');
  });

  test('on a phone the Identity tile is hidden and Contact fills the row; on desktop Contact keeps its 260px', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page);
    await expect(page.locator('#home-identity')).toBeHidden();
    const grid = await page.locator('#pg-home .grid').boundingBox();
    const contact = await page.locator('#pg-home .about-contact').boundingBox();
    expect(Math.abs(contact.width - grid.width)).toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(300);
    await expect(page.locator('#home-identity')).toBeVisible();
    expect(Math.round((await page.locator('#pg-home .about-contact').boundingBox()).width)).toBe(260);
  });
});

test.describe('game sounds', () => {
  test('sound is off by default: nothing plays', async ({ page }) => {
    await recordSounds(page);
    await open(page);
    await expect(fab(page)).toHaveAttribute('aria-pressed', 'false');
    await page.locator('#pz-tet-cv').scrollIntoViewIfNeeded();
    await page.locator('#pz-tet-cv').click();
    await expect(page.locator('#pz-tet-cv')).toHaveAttribute('data-state', 'playing');
    expect(await sfxLog(page)).toEqual([]);
  });

  test('no audio engine starts until sound is turned on', async ({ page }) => {
    await page.addInitScript(() => {
      window.__engines = 0;
      window.AudioContext = window.webkitAudioContext = class {
        constructor() { window.__engines++; this.state = 'running'; this.currentTime = 0; this.sampleRate = 8000; this.destination = {}; }
        createGain() { return { gain: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
        createBiquadFilter() { return { frequency: { value: 0 }, Q: { value: 0 }, connect() {} }; }
        createBuffer() { return { getChannelData: () => new Float32Array(8000) }; }
        createOscillator() { return { type: '', frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
        createBufferSource() { return { connect() {}, start() {}, stop() {} }; }
        resume() {}
      };
    });
    await open(page);
    await page.locator('#pz-tet-cv').scrollIntoViewIfNeeded();
    await page.locator('#pz-tet-cv').click();
    expect(await page.evaluate(() => window.__engines)).toBe(0);
    await fab(page).click();
    expect(await page.evaluate(() => window.__engines)).toBe(1);
  });

  test('the button turns sound on and off, and the choice survives a reload', async ({ page }) => {
    await recordSounds(page);
    await open(page);
    await fab(page).click();
    await expect(fab(page)).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => localStorage.getItem('vk-sound'))).toBe('1');
    expect(await sfxLog(page)).toContain('soundon');
    await page.reload();
    await expect(fab(page)).toHaveAttribute('aria-pressed', 'true');
    await fab(page).click();
    await expect(fab(page)).toHaveAttribute('aria-pressed', 'false');
    expect(await page.evaluate(() => localStorage.getItem('vk-sound'))).toBe('0');
  });

  test('flipboard, blocks, pong, eyes and dice each make their sound once sound is on', async ({ page }) => {
    await recordSounds(page);
    await open(page);
    await fab(page).click();
    await page.evaluate(() => { window.__played.length = 0; });
    await page.locator('#pz-flip').scrollIntoViewIfNeeded();
    await page.locator('#pz-flip').click();
    await expect.poll(() => sfxLog(page)).toContain('flip');
    await page.locator('#pz-tet-cv').scrollIntoViewIfNeeded();
    await page.locator('#pz-tet-cv').click();
    await expect.poll(() => sfxLog(page)).toContain('tstart');
    await page.locator('#pz-tet-cv').focus();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press(' ');
    await expect.poll(() => sfxLog(page)).toEqual(expect.arrayContaining(['tmove', 'trot', 'tdrop']));
    await page.locator('#pz-pong-w').scrollIntoViewIfNeeded();
    await page.locator('#pz-pong-w canvas').click();
    await expect.poll(() => sfxLog(page)).toContain('pstart');
    await page.locator('#pz-eyes-hit').scrollIntoViewIfNeeded();
    await page.locator('#pz-eyes-hit').click();
    await expect.poll(() => sfxLog(page)).toContain('wink');
    await page.locator('#pz-roll').scrollIntoViewIfNeeded();
    await page.locator('#pz-roll').click();
    await expect.poll(() => sfxLog(page)).toEqual(expect.arrayContaining(['roll', 'rollend']));
  });

  test('the automatic blink of the eyes stays silent', async ({ page }) => {
    await recordSounds(page);
    await open(page);
    await fab(page).click();
    await page.evaluate(() => { window.__played.length = 0; });
    await page.waitForTimeout(4500);
    expect(await sfxLog(page)).not.toContain('wink');
  });

  test('blocked storage does not break the page or the sound button', async ({ page }) => {
    await blockStorage(page, { session: true });
    const errors = await open(page);
    await expect(fab(page)).toBeVisible();
    await fab(page).click();
    await expect(fab(page)).toHaveAttribute('aria-pressed', 'true');
    expect(errors).toEqual([]);
  });

  test('the sound button shows only on the home page', async ({ page }) => {
    await open(page);
    await expect(fab(page)).toBeVisible();
    await goToPage(page, 'projects');
    await expect(fab(page)).toBeHidden();
    await goToPage(page, 'home');
    await expect(fab(page)).toBeVisible();
  });

  for (const theme of ['dark', 'light']) {
    test(`${theme}: Home tiles carry the same 1px outline and inner ring as the project cards`, async ({ page }) => {
      await presetTheme(page, theme);
      await page.setViewportSize({ width: 1440, height: 900 });
      await open(page);
      const edge = sel => page.locator(sel).first().evaluate(e => { const c = getComputedStyle(e); return { w: c.borderTopWidth, col: [c.borderTopColor, c.borderLeftColor, c.borderRightColor, c.borderBottomColor], ring: c.boxShadow.split(/,(?![^(]*\))/)[0].trim() }; });
      const card = await page.evaluate(() => { const e = document.querySelector('#pg-home .pcard'); const c = getComputedStyle(e); return { w: c.borderTopWidth, col: c.borderTopColor, ring: c.boxShadow.split(/,(?![^(]*\))/)[0].trim() }; });
      for (const sel of ['#pg-home .grid > .w.hue-blue', '#pg-home .grid > .about-contact']) {
        const tile = await edge(sel);
        expect(tile.w).toBe(card.w);
        for (const c of tile.col) expect(c, sel).toBe(card.col);
        expect(tile.ring, sel).toBe(card.ring);
      }
    });
  }

  test('light theme: Home chips and buttons are the same flat pills as the other pages, with the page accent as a tint when selected', async ({ page }) => {
    await presetTheme(page, 'light');
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page);
    const css = (sel, p) => page.locator(sel).first().evaluate((e, k) => getComputedStyle(e)[k], p);
    for (const sel of ['#pg-home .chip', '#home-glass button[aria-pressed="false"]', '.tet-ctl button']) {
      expect(await css(sel, 'backgroundImage'), sel + ' has no gradient').toBe('none');
      expect(await css(sel, 'boxShadow'), sel + ' has no bevel').toBe('none');
    }
    expect(await css('#pg-home .chip', 'borderTopLeftRadius')).toBe('100px'); // the same pill shape as the other pages
    const on = '#home-glass button[aria-pressed="true"]';
    expect(await css(on, 'backgroundImage'), 'selected has no gold gradient').toBe('none');
    expect(await css(on, 'boxShadow')).toBe('none');
    expect(await css(on, 'backgroundColor'), 'selected carries a tint').not.toMatch(/rgba\(\d+, \d+, \d+, 0\)|transparent/);
    expect(await css('#pg-home a.np', 'backgroundColor')).toBe('rgb(13, 13, 15)'); // the black main button, like Roadmap
    await page.evaluate(() => document.documentElement.classList.remove('light')); // dark keeps its own look
    expect(await css('#pg-home a.np', 'backgroundImage')).toContain('linear-gradient');
  });

  test('light theme: flip board keys are quiet white tiles with a soft lift, the last row faintly warm', async ({ page }) => {
    await presetTheme(page, 'light');
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page);
    const css = (sel, p) => page.locator(sel).first().evaluate((e, k) => getComputedStyle(e)[k], p);
    for (const sel of ['#pz-flap .r:first-child i', '#pz-flap .r:last-child i']) {
      const bg = await css(sel, 'backgroundImage');
      expect(bg, sel + ' is a soft white gradient').toMatch(/^linear-gradient\(rgb\(255, 255, 255\), rgba\(2[34]\d, 2[34]\d, 2[2-5]\d, 0\.95\)\)$/);
      expect(bg, sel + ' lost the strong blue and champagne bevel').not.toMatch(/226, 236, 246|218, 232, 245|236, 205, 175/);
      const sh = await css(sel, 'boxShadow');
      expect(sh, sel + ' keeps a soft lift').toMatch(/0px 4px 8px -6px/);
      expect(sh, sel + ' lost the champagne inner bevel').not.toContain('205, 150, 100');
    }
    expect(await css('#pz-flap .r:last-child i', 'color')).toBe('rgb(122, 78, 36)'); // warm brown letters on the last row
    expect(await css('#pz-flap .r:first-child i', 'color')).toBe('rgb(20, 32, 44)');
  });

  test('light theme: Home sits on the same neutral page as the other pages, with no corner wash and only faint tilted pills', async ({ page }) => {
    await presetTheme(page, 'light');
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page);
    const home = await page.evaluate(() => ({
      body: getComputedStyle(document.body).backgroundColor,
      wash: getComputedStyle(document.querySelector('#gl-bg'), '::before').display,
      pills: [...document.querySelectorAll('#gl-bg i')].slice(0, 2).map(i => ({ display: getComputedStyle(i).display, opacity: +getComputedStyle(i).opacity })),
    }));
    expect(home.wash).toBe('none');
    // faint, not gone: shown, but well under the dark theme's .40
    for (const pill of home.pills) { expect(pill.display).not.toBe('none'); expect(pill.opacity).toBeGreaterThan(0.1); expect(pill.opacity).toBeLessThanOrEqual(0.35); }
    await goToPage(page, 'projects');
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(home.body);
    expect(await page.evaluate(() => getComputedStyle(document.querySelector('#gl-bg'), '::before').backgroundImage)).toBe('none');
  });

  test('dark theme keeps the blue and champagne corner glow and the two pills on Home', async ({ page }) => {
    await presetTheme(page, 'dark');
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page);
    const dark = await page.evaluate(() => ({
      wash: getComputedStyle(document.querySelector('#gl-bg'), '::before').backgroundImage,
      pills: [...document.querySelectorAll('#gl-bg i')].slice(0, 2).map(i => getComputedStyle(i).display),
    }));
    expect(dark.wash).toContain('radial-gradient');
    expect(dark.pills).not.toContain('none');
  });

  test('light theme: the glass widget picks how strong the pills are (plain none, soft glow faint, shapes clearer)', async ({ page }) => {
    const readPills = async glb => {
      await page.addInitScript(g => localStorage.setItem('vk-glass', JSON.stringify({ gl: 'on', gls: 'light', glb: g })), glb);
      await open(page);
      return page.evaluate(() => ({
        glb: document.documentElement.getAttribute('data-glb'),
        wash: getComputedStyle(document.querySelector('#gl-bg'), '::before').display,
        pills: [...document.querySelectorAll('#gl-bg i')].slice(0, 2).map(i => ({ display: getComputedStyle(i).display, opacity: +getComputedStyle(i).opacity })),
      }));
    };
    await presetTheme(page, 'light');
    await page.setViewportSize({ width: 1440, height: 900 });
    const glow = await readPills('glow');
    const shapes = await readPills('shapes');
    const plain = await readPills('plain');
    expect([glow.glb, shapes.glb, plain.glb]).toEqual(['glow', 'shapes', 'plain']);
    expect([glow.wash, shapes.wash, plain.wash]).toEqual(['none', 'none', 'none']);
    expect(plain.pills.map(p => p.display)).toEqual(['none', 'none']);
    expect(glow.pills.map(p => p.display)).not.toContain('none');
    for (let i = 0; i < 2; i++) expect(shapes.pills[i].opacity).toBeGreaterThan(glow.pills[i].opacity);
  });
});
