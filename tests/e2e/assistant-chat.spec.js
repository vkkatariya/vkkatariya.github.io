// @ts-check
import { test, expect } from '@playwright/test';

// Chat window redesign: husky side panel (desktop) / husky strip (phone), outfit switcher, quick topics, Send inside the input.
const SPA = '/';
const SOFT = SPA + '?hk=soft';

async function open(page, url = SPA) {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.addInitScript(() => { try { sessionStorage.setItem('vk-hello', '1'); } catch (e) { /* blocked */ } });
  await page.goto(url);
  await expect(page.locator('#pg-home')).toHaveClass(/active/);
  return errors;
}
async function noGL(page) {
  await page.addInitScript(() => {
    const g = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/i.test(String(t)) ? null : g.call(this, t, ...a); };
  });
}
async function settled(page) {
  await expect.poll(() => page.evaluate(() => !!window.vkHusky || !!document.querySelector('.hk-none:not([hidden])')), { timeout: 20000 }).toBe(true);
  return page.evaluate(() => !!window.vkHusky);
}
async function openChat(page) {
  await page.locator('#as-max').scrollIntoViewIfNeeded();
  await page.locator('#as-max').click();
  const dlg = page.locator('.asw [role="dialog"]');
  await expect(dlg).toBeVisible();
  return dlg;
}

test.describe('assistant chat window', () => {
  for (const [width, height] of [[1440, 900], [1024, 700], [390, 844], [320, 640]]) {
    test(`layout at ${width}x${height}: everything sits inside the window, nothing scrolls sideways`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await noGL(page);
      const errors = await open(page);
      await settled(page);
      const dlg = await openChat(page);
      await expect(dlg.locator('.asw-hd h3')).toHaveCSS('text-transform', 'uppercase');
      const out = await page.evaluate(() => {
        const p = document.querySelector('.asw .sx-panel').getBoundingClientRect();
        return [...document.querySelectorAll('.asw-hd, .asw-ctl button, .asw .hk-stage, .asw-tops, .asw-log, .asw form, .asw .send')]
          .filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < p.left - 1 || r.right > p.right + 1 || r.top < p.top - 1 || r.bottom > p.bottom + 1); })
          .map(e => e.className || e.tagName);
      });
      expect(out).toEqual([]);
      // Send lives inside the input pill
      const [q, send] = await Promise.all([dlg.locator('.asw-q').boundingBox(), dlg.locator('.send').boundingBox()]);
      expect(send.x).toBeGreaterThanOrEqual(q.x);
      expect(send.x + send.width).toBeLessThanOrEqual(q.x + q.width + 0.5);
      expect(await page.evaluate(() => document.querySelector('.asw .sx-panel').scrollWidth <= document.querySelector('.asw .sx-panel').clientWidth)).toBe(true);
      // desktop: topics stack in the side panel, left of the chat log; phone: one row above the input
      const [tops, logBox] = await Promise.all([dlg.locator('.asw-tops').boundingBox(), dlg.locator('.asw-log').boundingBox()]);
      if (width >= 861) expect(tops.x + tops.width).toBeLessThanOrEqual(logBox.x + 1);
      else expect(tops.y).toBeGreaterThanOrEqual(logBox.y + logBox.height - 1);
      expect(errors).toEqual([]);
    });
  }

  test('a quick topic in the side panel asks it in the chat', async ({ page }) => {
    await noGL(page);
    await open(page);
    const dlg = await openChat(page);
    await dlg.locator('.asw-tops .as-chip', { hasText: 'homelab' }).click();
    await expect(dlg.locator('.msg.me').last()).toHaveText('Tell me about the homelab');
    await expect(dlg.locator('.msg').last()).toContainText('Proxmox', { timeout: 6000 });
  });

  test('without WebGL the outfit switcher is hidden and the window says so', async ({ page }) => {
    await noGL(page);
    await open(page);
    await settled(page);
    const dlg = await openChat(page);
    await expect(dlg.locator('.asw-fits')).toBeHidden();
    await expect(dlg.locator('.hk-stage .hk-none')).toBeVisible();
  });

  test('outfit switcher: radio group, arrow keys, avatar follows, choice survives a reload', async ({ page }) => {
    test.setTimeout(90_000); // the husky is sculpted twice (before and after the reload), slow on software WebGL
    const errors = await open(page, SOFT);
    test.skip(!(await settled(page)), 'no WebGL in this browser');
    const dlg = await openChat(page);
    const radios = dlg.locator('.asw-fit [role="radio"]');
    await expect(radios).toHaveCount(5);
    await expect(radios.first()).toHaveAttribute('aria-checked', 'true');
    await radios.nth(1).click();
    await expect(radios.nth(1)).toHaveAttribute('aria-checked', 'true');
    expect(await page.evaluate(() => window.vkHusky.outfit())).toBe('captain');
    await expect(dlg.locator('.asw-av img')).toHaveAttribute('src', /outfit-captain\.webp/);
    await page.keyboard.press('ArrowRight');
    await expect(radios.nth(2)).toHaveAttribute('aria-checked', 'true');
    await expect(radios.nth(2)).toBeFocused();
    expect(await page.evaluate(() => window.vkHusky.outfit())).toBe('dev');
    await page.keyboard.press('Escape');
    await page.reload();
    await settled(page);
    expect(await page.evaluate(() => window.vkHusky.outfit())).toBe('dev');
    await page.evaluate(() => { try { localStorage.removeItem('vk-outfit'); } catch (e) { /* blocked */ } });
    expect(errors).toEqual([]);
  });

  test('answers vary husky reactions and never repeat the same gesture back-to-back', async ({ page }) => {
    await page.addInitScript(() => {
      window.__reacts = [];
      const cv = document.createElement('canvas');
      let fit = 'none';
      window.createHusky = () => ({
        canvas: cv,
        mount(el) { el.append(cv); },
        look() {}, think() {}, talk() {}, wave() {}, pop() {},
        outfit(id) { if (id) fit = id; return fit; },
        react(g) { window.__reacts.push(g); },
      });
    });
    await open(page);
    await expect.poll(() => page.evaluate(() => !!window.vkHusky)).toBe(true);
    const dlg = await openChat(page);
    const topics = dlg.locator('.asw-tops .as-chip');
    for (let i = 0; i < 4; i++) {
      await topics.nth(i).click();
      await expect.poll(() => page.evaluate(() => window.__reacts.length), { timeout: 3000 }).toBe(i + 1);
    }
    // ask the same topic twice in a row: still varies and never repeats back-to-back
    await topics.first().click();
    await expect.poll(() => page.evaluate(() => window.__reacts.length), { timeout: 3000 }).toBe(5);
    await topics.first().click();
    await expect.poll(() => page.evaluate(() => window.__reacts.length), { timeout: 3000 }).toBe(6);
    const reacts = await page.evaluate(() => window.__reacts.slice());
    expect(new Set(reacts).size).toBeGreaterThanOrEqual(3);
    for (let i = 1; i < reacts.length; i++) expect(reacts[i]).not.toBe(reacts[i - 1]);
  });

  test('every outfit thumbnail loads', async ({ page }) => {
    for (const n of ['none', 'captain', 'dev', 'hermes', 'engineer']) {
      const r = await page.request.get(`/assets/husky/outfit-${n}.webp`);
      expect(r.status(), n).toBe(200);
    }
  });

  test('overlay coordination: / stays blocked while chat is open and Ctrl+K switches cleanly to search', async ({ page }) => {
    await noGL(page);
    const errors = await open(page);
    const dlg = await openChat(page);
    // focus a non-input button inside chat and press /: search must NOT open behind chat
    await dlg.locator('.asw-close').focus();
    await page.keyboard.press('/');
    await expect(page.locator('#sxOv')).toBeHidden();
    await expect(dlg).toBeVisible();
    // Ctrl+K closes chat and opens search on top with scroll lock kept intact
    await page.keyboard.press('Control+k');
    await expect(page.locator('.asw')).toBeHidden();
    await expect(page.locator('#sxOv')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('hidden');
    await page.keyboard.press('Escape');
    await expect(page.locator('#sxOv')).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('');
    expect(errors).toEqual([]);
  });

  test('widget host lifecycle: leaving Home closes chat and pauses husky, returning resumes it', async ({ page }) => {
    await page.addInitScript(() => {
      window.__hkEvents = [];
      const cv = document.createElement('canvas');
      let fit = 'none';
      window.createHusky = () => ({
        canvas: cv,
        mount(el) { el.append(cv); },
        look() {}, think() {}, talk() {}, wave() {}, pop() {}, react() {},
        outfit(id) { if (id) fit = id; return fit; },
        pause() { window.__hkEvents.push('pause'); },
        resume() { window.__hkEvents.push('resume'); },
      });
    });
    const errors = await open(page);
    await expect.poll(() => page.evaluate(() => !!window.vkHusky)).toBe(true);
    await openChat(page);
    await page.evaluate(() => { window.__hkEvents.length = 0; window.VKNav.navigate('projects', { syncHash: true }); });
    await expect(page.locator('#pg-projects')).toHaveClass(/active/);
    await expect(page.locator('.asw')).toBeHidden();
    expect(await page.evaluate(() => window.__hkEvents.slice())).toContain('pause');
    await page.evaluate(() => { window.__hkEvents.length = 0; window.VKNav.navigate('home', { syncHash: true }); });
    await expect(page.locator('#pg-home')).toHaveClass(/active/);
    expect(await page.evaluate(() => window.__hkEvents.slice())).toContain('resume');
    expect(errors).toEqual([]);
  });
});
