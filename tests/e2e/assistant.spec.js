// @ts-check
import { test, expect } from '@playwright/test';

const SPA = '/';
// The helper refuses software WebGL (SwiftShader, llvmpipe) on purpose, because it stalls the page. The 3D tests opt in with ?hk=soft.
const SOFT = SPA + '?hk=soft';

/** Open Home. By default the landing hello is switched off (the tab already "saw" it). */
async function open(page, { intro = false, url = SPA } = {}) {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  if (!intro) await page.addInitScript(() => { try { sessionStorage.setItem('vk-hello', '1'); } catch (e) { /* blocked */ } });
  await page.goto(url, intro ? { waitUntil: 'domcontentloaded' } : undefined);
  await expect(page.locator('#pg-home')).toHaveClass(/active/);
  return errors;
}
/** Chat, bubble and layout checks do not need 3D: without WebGL the tile shows a short note and the chat still works.
 *  This also keeps them fast where WebGL is software-rendered (CI). */
async function noGL(page) {
  await page.addInitScript(() => {
    const g = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/i.test(String(t)) ? null : g.call(this, t, ...a); };
  });
}
/** The tile either has the 3D helper or, without WebGL, a visible fallback note. Wait for whichever comes. */
async function settled(page) {
  await expect.poll(() => page.evaluate(() => !!window.vkHusky || !!document.querySelector('.hk-none:not([hidden])')), { timeout: 20000 }).toBe(true);
  return page.evaluate(() => !!window.vkHusky);
}

test.describe('assistant tile', () => {
  test('replaces the flip board, keeps the clock readout, says hello', async ({ page }) => {
    const errors = await open(page);
    await expect(page.locator('#pz-flip')).toHaveCount(0);
    await expect(page.locator('#home-clock #as-max')).toHaveCount(1);
    await expect(page.locator('#home-clock .a-bub')).toContainText('Hello');
    await expect(page.locator('#ch')).toHaveText(/^\d\d$/);
    await settled(page);
    expect(errors).toEqual([]);
  });

  test('the 3D bundle is its own content-hashed file, requested once, after the page is up', async ({ page }) => {
    const urls = [];
    page.on('request', r => { if (/husky\.[0-9a-f]{8}\.min\.js/.test(r.url())) urls.push(r.url()); });
    await open(page, { url: SOFT });
    await settled(page);
    expect(urls).toHaveLength(1);
    expect(urls[0]).toMatch(/assets\/husky\.[0-9a-f]{8}\.min\.js$/);
    expect(await page.locator('script[src*="husky."]').count()).toBe(1);
  });

  test('cost guard: no 3D bundle without GPU or off-Home, and no outfit thumbnails until chat opens', async ({ page }) => {
    const bundleReqs = [], thumbReqs = [];
    page.on('request', r => {
      if (/husky\.[0-9a-f]{8}\.min\.js/.test(r.url())) bundleReqs.push(r.url());
      if (/assets\/husky\/outfit-.*\.webp/.test(r.url())) thumbReqs.push(r.url());
    });
    // 1. Without WebGL on Home: 0 bundle fetches and 0 outfit thumbnails fetched
    await noGL(page);
    await open(page);
    await settled(page);
    await page.waitForTimeout(300);
    expect(bundleReqs).toEqual([]);
    expect(thumbReqs).toEqual([]);

    // 2. Deep-linking to #projects (even with ?hk=soft): 0 bundle fetches and 0 thumbnails
    await page.goto(SOFT + '#projects');
    await expect(page.locator('#pg-projects')).toHaveClass(/active/);
    await page.waitForTimeout(300);
    expect(bundleReqs).toEqual([]);
    expect(thumbReqs).toEqual([]);

    // 3. Opening chat on Home loads the outfit thumbnails on demand
    await page.goto(SPA);
    await expect(page.locator('#pg-home')).toHaveClass(/active/);
    await settled(page);
    expect(thumbReqs).toEqual([]);
    await page.locator('#as-max').click();
    await expect(page.locator('.asw [role="dialog"]')).toBeVisible();
    await expect.poll(() => thumbReqs.length).toBeGreaterThanOrEqual(5);
  });

  test('a software renderer gets the note instead of a stalled page (unless ?hk=soft)', async ({ page }) => {
    await open(page);
    await settled(page);
    const soft = await page.evaluate(() => {
      const c = document.createElement('canvas'), gl = c.getContext('webgl'), x = gl && gl.getExtension('WEBGL_debug_renderer_info');
      return !!x && /swiftshader|llvmpipe|softpipe|software/i.test(String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)));
    });
    test.skip(!soft, 'this browser has a hardware renderer');
    await expect(page.locator('.hk-none')).toBeVisible();
    await expect(page.locator('#home-clock .as-chip').first()).toBeVisible();
  });

  test('fur tier: lite by default, rich only when asked for', async ({ page }) => {
    test.setTimeout(60_000); // the husky is sculpted twice (lite then rich), slow on software WebGL
    await open(page, { url: SOFT });
    test.skip(!(await settled(page)), 'no WebGL in this browser');
    expect(await page.evaluate(() => window.vkHusky.fur())).toBe('lite');
    await page.goto(SOFT + '&fur=rich');
    await expect(page.locator('#pg-home')).toHaveClass(/active/);
    await settled(page);
    expect(await page.evaluate(() => window.vkHusky.fur())).toBe('rich');
  });

  test('performance guard: the helper reports its mode and never blocks the page for good', async ({ page }) => {
    await open(page, { url: SOFT });
    test.skip(!(await settled(page)), 'no WebGL in this browser');
    expect(['full', 'reduced', 'static']).toContain(await page.evaluate(() => window.vkHusky.perf()));
    await expect(page.locator('#as-max')).toBeEnabled();
  });

  test('a chip changes what the bubble says and the page stays quiet while sound is off', async ({ page }) => {
    await noGL(page);
    await page.addInitScript(() => {
      window.__ac = 0; const A = window.AudioContext;
      if (A) window.AudioContext = function (...a) { window.__ac++; return new A(...a); };
    });
    const errors = await open(page);
    await page.locator('#home-clock .as-chip', { hasText: 'homelab' }).click();
    await expect(page.locator('#home-clock .a-bub')).toContainText('Proxmox', { timeout: 6000 });
    expect(await page.evaluate(() => window.__ac)).toBe(0);
    expect(errors).toEqual([]);
  });

  test('maximise opens a modal chat that answers, escapes and returns focus', async ({ page }) => {
    await noGL(page);
    const errors = await open(page);
    await page.locator('#as-max').scrollIntoViewIfNeeded();
    await page.locator('#as-max').click();
    const dlg = page.locator('.asw [role="dialog"]');
    await expect(dlg).toBeVisible();
    await expect(dlg).toHaveAttribute('aria-modal', 'true');
    await dlg.locator('input').fill('Tell me about Finance Buddy');
    await dlg.locator('input').press('Enter');
    await expect(dlg.locator('.msg').last()).toContainText('993', { timeout: 6000 });
    await expect(dlg.locator('.msg .lk a, .msg .lk button').first()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.asw')).toBeHidden();
    await expect(page.locator('#as-max')).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('');
    expect(errors).toEqual([]);
  });

  test('an unknown question gets an honest answer, not a made-up one', async ({ page }) => {
    await noGL(page);
    await open(page);
    await page.locator('#as-max').scrollIntoViewIfNeeded();
    await page.locator('#as-max').click();
    const dlg = page.locator('.asw [role="dialog"]');
    await dlg.locator('input').fill('blah quokka blah');
    await dlg.locator('input').press('Enter');
    await expect(dlg.locator('.msg').last()).toContainText('I do not have a script for that yet', { timeout: 6000 });
  });

  test('landing hello: first visit only, plays over painted Home, ends by itself, Skip works', async ({ page }) => {
    const errors = await open(page, { intro: true, url: SOFT });
    test.skip(!(await settled(page)), 'no WebGL in this browser');
    // the hello lasts only 3 s, so find the overlay and press Skip in one step instead of waiting for 'stable'
    await expect.poll(() => page.evaluate(() => {
      const b = [...document.querySelectorAll('.hi-ov button')].find(x => x.textContent === 'Skip');
      if (b) b.click();
      return !!b;
    }), { intervals: [50], timeout: 15000 }).toBe(true);
    await expect(page.locator('.hi-ov')).toHaveCount(0, { timeout: 4000 });
    await page.reload();
    await expect(page.locator('#pg-home')).toHaveClass(/active/);
    await settled(page);
    await page.waitForTimeout(800);
    await expect(page.locator('.hi-ov')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('hello overlay uses a plain blurred backdrop with no oval glow', async ({ page }) => {
    await noGL(page);
    await open(page);
    const st = await page.evaluate(() => {
      const o = document.createElement('div');
      o.className = 'hi-ov';
      document.body.append(o);
      const cs = getComputedStyle(o);
      const res = {
        blur: cs.backdropFilter || cs.webkitBackdropFilter || '',
        before: getComputedStyle(o, '::before').content,
        after: getComputedStyle(o, '::after').content,
      };
      o.remove();
      return res;
    });
    expect(st.blur).toContain('blur(');
    expect(st.before).toBe('none');
    expect(st.after).toBe('none');
  });

  test('reduced motion: no landing hello and the bubble text appears at once', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const errors = await open(page, { intro: true });
    await settled(page);
    await page.waitForTimeout(500);
    await expect(page.locator('.hi-ov')).toHaveCount(0);
    await page.locator('#home-clock .as-chip', { hasText: 'contact' }).click();
    await expect(page.locator('#home-clock .a-bub')).toContainText('email and GitHub', { timeout: 1500 });
    expect(errors).toEqual([]);
  });

  test('blocked storage does not break the tile', async ({ page }) => {
    await noGL(page);
    await page.addInitScript(() => {
      const boom = () => { throw new Error('blocked'); };
      Storage.prototype.getItem = boom; Storage.prototype.setItem = boom;
    });
    const errors = await open(page, { intro: true });
    await expect(page.locator('#home-clock #as-max')).toBeVisible();
    await settled(page);
    expect(errors).toEqual([]);
  });

  for (const width of [1440, 800, 390, 360]) {
    test(`layout at ${width}px: tile content stays inside the tile and the page does not scroll sideways`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page);
      await settled(page);
      await page.waitForTimeout(500);
      const res = await page.evaluate(() => {
        const tile = /** @type {HTMLElement} */ (document.getElementById('home-clock')), r = tile.getBoundingClientRect();
        const inside = [...tile.querySelectorAll('button,canvas,.a-bub,.as-chips,.wlbl-row')].filter(k => {
          const q = k.getBoundingClientRect(); return q.width > 0 && (q.left < r.left - 1 || q.right > r.right + 1 || q.bottom > r.bottom + 1);
        }).map(k => k.className || k.tagName);
        return { inside, overflow: document.documentElement.scrollWidth - innerWidth, h: r.height };
      });
      expect(res.inside).toEqual([]);
      expect(res.overflow).toBeLessThanOrEqual(0);
      expect(res.h).toBeGreaterThan(300);
    });
  }
  test('sound goes through the page sound board: chips and the chat window ask for the assistant voices once sound is on', async ({ page }) => {
    await noGL(page);
    await page.addInitScript(() => {
      window.__played = [];
      window.VKSynth = { ready: () => true, unlock() {}, play(name) { window.__played.push(name); } };
    });
    const errors = await open(page);
    await page.locator('#home-clock .as-chip', { hasText: 'homelab' }).click();
    expect(await page.evaluate(() => window.__played.filter(n => n[0] === 'a'))).toEqual([]); // sound is off by default: silence
    await page.locator('.sfx-fab').click();
    await page.evaluate(() => { window.__played.length = 0; });
    await page.locator('#home-clock .as-chip', { hasText: 'intern' }).click();
    await expect.poll(() => page.evaluate(() => window.__played.slice())).toContain('achip');
    await page.locator('#as-max').click();
    await expect.poll(() => page.evaluate(() => window.__played.slice())).toContain('aopen');
    await page.keyboard.press('Escape');
    await expect.poll(() => page.evaluate(() => window.__played.slice())).toContain('aclose');
    expect(await page.evaluate(() => Object.keys(window).filter(k => /^VK/.test(k)).sort())).toEqual(['VKCore', 'VKNav', 'VKSynth']); // no new globals
    expect(errors).toEqual([]);
  });

  test('a link in a chat answer closes the window and opens that page', async ({ page }) => {
    await noGL(page);
    const errors = await open(page);
    await page.locator('#as-max').click();
    await page.locator('.asw input').fill('what has he built');
    await page.locator('.asw input').press('Enter');
    await page.locator('.asw .msg .lk button', { hasText: 'Open projects' }).last().click();
    await expect(page.locator('.asw')).toBeHidden();
    await expect(page.locator('#pg-projects')).toHaveClass(/active/);
    await expect(page).toHaveURL(/#projects$/);
    expect(errors).toEqual([]);
  });

  test('outfits: captain (cowboy), dev, hermes and engineer switch on the live husky and back', async ({ page }) => {
    const errors = await open(page, { url: SOFT });
    test.skip(!(await settled(page)), 'no WebGL in this browser');
    const got = await page.evaluate(() => ['captain', 'dev', 'hermes', 'engineer', 'cowboy', 'pirate', 'none'].map(o => window.vkHusky.outfit(o)));
    expect(got).toEqual(['captain', 'dev', 'hermes', 'engineer', 'captain', 'none', 'none']);
    expect(errors).toEqual([]);
  });
});
