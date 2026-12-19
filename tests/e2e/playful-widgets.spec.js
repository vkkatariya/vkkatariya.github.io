// @ts-check
import { test, expect } from '@playwright/test';
import { SPA, goToPage, blockStorage, settled } from './support.js';

async function open(page) {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(SPA);
  await expect(page.locator('#pg-home')).toHaveClass(/active/);
  await page.evaluate(() => document.fonts.ready); // a font swap moves the board; measure only after it
  await settled(page);
  return errors;
}
const tet = page => page.locator('#pz-tet-cv');
const pieceX = async page => Number((await tet(page).getAttribute('data-piece'))?.split(',')[0]);
async function startBlocks(page) {
  await page.locator('#pz-tet').evaluate(el => el.scrollIntoView({ behavior: 'instant', block: 'center' }));
  await tet(page).click();
  await expect(tet(page)).toHaveAttribute('data-state', 'playing');
}

test.describe('playful home widgets', () => {
  test('the five widgets replace the old tiles and the glass widget stays', async ({ page }) => {
    const errors = await open(page);
    for (const id of ['#home-clock #pz-flap', '#pz-tet', '#pz-pong-w', '#pz-eyes', '#pz-dice', '#home-glass']) await expect(page.locator('#pg-home ' + id)).toHaveCount(1);
    await expect(page.locator('#pg-home .skill-row')).toHaveCount(0);
    await expect(page.locator('#pg-home')).not.toContainText('featured · hermes oauth');
    await expect(page.locator('#pg-about .skill-group').first()).toBeAttached(); // skills still live on About
    expect(errors).toEqual([]);
  });

  test('flip board: a tap shows the next message and the time stays underneath', async ({ page }) => {
    await open(page);
    const text = () => page.locator('#pz-flap i').allTextContents().then(a => a.join(''));
    await expect.poll(text).toBe('HALLOIBUILDTHINGSTHATRUN');
    await page.locator('#pz-flip').click();
    await expect.poll(text).toBe('MLINFRAFULLSTACK');
    await expect(page.locator('#pz-flap i.go')).toHaveCount(0);
    await expect(page.locator('#ch')).toHaveText(/^\d\d$/);
    await expect(page.locator('#cd')).not.toBeEmpty();
  });

  test('clock: a tick that changes nothing leaves the DOM alone', async ({ page }) => {
    // Rewriting the three clock text nodes every second made the first rewrite (about 1 s in) count as a late
    // Largest Contentful Paint candidate, and is three needless DOM writes per second. A fixed time keeps the
    // minute from rolling over while we watch.
    await page.clock.install({ time: new Date('2026-12-07T23:10:00') });
    await open(page);
    await expect(page.locator('#cd')).toHaveText('mon · 07 dec 2026');
    const writes = await page.evaluate(() => new Promise(resolve => {
      let n = 0;
      new MutationObserver(r => { n += r.length; }).observe(document.querySelector('#home-clock .pz-ft'), { subtree: true, childList: true, characterData: true });
      setTimeout(() => resolve(n), 3500);
    }));
    expect(writes).toBe(0);
  });

  test('clock: it still follows the time when the minute rolls over', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-07T23:59:58') });
    await open(page);
    await expect(page.locator('#ch')).toHaveText('23');
    await expect(page.locator('#cm')).toHaveText('59');
    await page.clock.runFor(3000);
    await expect(page.locator('#ch')).toHaveText('00');
    await expect(page.locator('#cm')).toHaveText('00');
    await expect(page.locator('#cd')).toHaveText('tue · 08 dec 2026');
  });

  test('startup reads the viewport width without forcing a layout while the page is still parsing', async ({ page }) => {
    // window.innerWidth makes the browser lay the page out on the spot. At load that ran the first layout inside
    // the parser (PageSpeed: "forced reflow"); matchMedia answers the same question without it.
    await page.addInitScript(() => {
      const d = Object.getOwnPropertyDescriptor(window, 'innerWidth');
      window.__widthReadsWhileParsing = 0;
      Object.defineProperty(window, 'innerWidth', { configurable: true, get() { if (document.readyState === 'loading') window.__widthReadsWhileParsing++; return d.get.call(window); }, set: d.set });
    });
    await open(page);
    expect(await page.evaluate(() => window.__widthReadsWhileParsing)).toBe(0);
  });

  test('activity grid: 20 columns on a phone, 26 on a desktop', async ({ page }) => {
    for (const [width, cols] of [[390, 20], [1440, 26]]) {
      await page.setViewportSize({ width, height: 900 });
      await open(page);
      expect(await page.locator('#cg .cc').count()).toBe(cols * 5);
    }
  });

  test('flip board: a tap flips the cells without forcing a layout per letter change', async ({ page }) => {
    await open(page);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Performance.enable');
    const layouts = async () => (await cdp.send('Performance.getMetrics')).metrics.find(m => m.name === 'LayoutCount').value;
    const before = await layouts();
    await page.locator('#pz-flip').click();
    await expect.poll(() => page.locator('#pz-flap i').first().evaluate(el => el.getAnimations().length)).toBeGreaterThan(0); // it does flip
    await expect.poll(() => page.locator('#pz-flap i').evaluateAll(els => els.reduce((n, el) => n + el.getAnimations().length, 0))).toBe(0); // and settles
    // 32 cells change 3 to 10 times each: reading offsetWidth to restart the CSS class cost about 200 layouts here
    expect((await layouts()) - before).toBeLessThan(60);
  });

  test('blocks: keys move the piece, two long pieces clear a line, best score survives a reload', async ({ page }) => {
    await page.addInitScript(() => { Math.random = () => 0; }); // every piece is the long one
    const errors = await open(page);
    await startBlocks(page);
    await tet(page).focus();
    for (const k of ['ArrowLeft', 'ArrowLeft', ' ', 'ArrowRight', 'ArrowRight', ' ']) await page.keyboard.press(k);
    await expect(page.locator('#pz-lines')).toHaveText('lines 1');
    await expect(page.locator('#pz-best')).toHaveText('best 1');
    await page.reload();
    await expect(page.locator('#pz-best')).toHaveText('best 1');
    expect(errors).toEqual([]);
  });

  test('blocks: buttons and gestures work, and a full stack ends the game', async ({ page }) => {
    await page.addInitScript(() => { Math.random = () => 0; });
    await open(page);
    await startBlocks(page);
    expect(await pieceX(page)).toBe(2);
    await page.locator('#pz-tet [data-act="left"]').click();
    expect(await pieceX(page)).toBe(1);
    await page.locator('#pz-tet [data-act="right"]').click();
    expect(await pieceX(page)).toBe(2);
    await page.locator('#pz-tet [data-act="rot"]').click();
    expect((await tet(page).getAttribute('data-piece'))?.endsWith(',1')).toBe(true); // upright: one column wide
    // aim at the board only once the canvas really is under that point (the layout can still shift on a slow runner)
    const aim = async () => { await page.locator('#pz-tet').evaluate(el => el.scrollIntoView({ behavior: 'instant', block: 'center' })); const box = await tet(page).boundingBox(); if (!box) throw new Error('no board'); return { x: box.x + box.width / 2, y: box.y + box.height / 2 }; };
    await expect.poll(async () => { const p = await aim(); return page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.id, [p.x, p.y]); }, { message: 'the board is under the pointer' }).toBe('pz-tet-cv');
    const { x: cx, y: cy } = await aim();
    const x0 = await pieceX(page);
    await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx + 60, cy, { steps: 8 }); await page.mouse.up();
    expect(await pieceX(page)).toBeGreaterThan(x0);
    for (let i = 0; i < 40 && (await tet(page).getAttribute('data-state')) === 'playing'; i++) { await tet(page).focus(); await page.keyboard.press(' '); } // hard drops until the stack reaches the top
    await expect(tet(page)).toHaveAttribute('data-state', 'over');
    await tet(page).focus();
    await page.keyboard.press('Enter');
    await expect(tet(page)).toHaveAttribute('data-state', 'playing');
  });

  test('only one game runs, and games pause when you leave the page', async ({ page }) => {
    await open(page);
    const pong = page.locator('#pz-canvas');
    await pong.scrollIntoViewIfNeeded();
    await pong.click();
    await expect(pong).toHaveAttribute('data-state', 'playing');
    await startBlocks(page);
    await expect(pong).toHaveAttribute('data-state', 'paused');
    await goToPage(page, 'about');
    await expect(tet(page)).toHaveAttribute('data-state', 'paused');
  });

  test('eyes follow the pointer without tearing down SVG nodes', async ({ page }) => {
    await open(page);
    await page.mouse.move(5, 5);
    const a = await page.locator('#pz-eyes-art').innerHTML();
    await page.evaluate(() => {
      window.__eyeChildSwaps = 0;
      new MutationObserver(rs => {
        for (const r of rs) if (r.type === 'childList') window.__eyeChildSwaps++;
      }).observe(document.getElementById('pz-eyes-art'), { childList: true, subtree: true });
    });
    await page.mouse.move(1200, 700);
    await expect.poll(() => page.locator('#pz-eyes-art').innerHTML()).not.toBe(a);
    expect(await page.evaluate(() => window.__eyeChildSwaps)).toBe(0);
  });

  test('pong: active frames do not rewrite #pz-score or data-state between score changes', async ({ page }) => {
    await open(page);
    const pong = page.locator('#pz-canvas');
    await pong.scrollIntoViewIfNeeded();
    await pong.click();
    await expect(pong).toHaveAttribute('data-state', 'playing');
    const scoreBefore = await page.locator('#pz-score').textContent();
    const writes = await page.evaluate(() => new Promise(resolve => {
      let n = 0;
      const mo = new MutationObserver(rs => { n += rs.length; });
      mo.observe(document.getElementById('pz-score'), { childList: true, characterData: true, subtree: true });
      mo.observe(document.getElementById('pz-canvas'), { attributes: true, attributeFilter: ['data-state'] });
      setTimeout(() => { mo.disconnect(); resolve(n); }, 250);
    }));
    if (await page.locator('#pz-score').textContent() === scoreBefore) {
      expect(writes).toBe(0);
    }
  });

  test('dice rolls a project and opens it', async ({ page }) => {
    await open(page);
    await expect(page.locator('#pz-open')).toBeDisabled();
    await page.locator('#pz-roll').click();
    await expect(page.locator('#pz-open')).toBeEnabled();
    await expect(page.locator('#pz-open')).toHaveText(/→$/);
    await page.locator('#pz-open').click();
    await expect(page.locator('#pg-projects')).toHaveClass(/active/);
  });

  test('blocked storage: the widgets still work', async ({ page }) => {
    await blockStorage(page);
    const errors = await open(page);
    await startBlocks(page);
    await page.locator('#pz-roll').click();
    await expect(page.locator('#pz-open')).toBeEnabled();
    expect(errors.filter(e => !e.includes('blocked'))).toEqual([]);
  });

  for (const width of [1440, 1000, 800, 390, 360]) {
    test(`layout at ${width}px: nothing spills out of a widget and the grid has no holes above About`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page);
      const res = await page.evaluate(() => {
        const grid = /** @type {HTMLElement} */ (document.querySelector('#pg-home .grid'));
        const tiles = /** @type {HTMLElement[]} */ ([...grid.children]).filter(e => e.offsetWidth);
        const spill = ['home-clock', 'pz-tet', 'pz-pong-w', 'pz-eyes', 'pz-dice'].filter(id => {
          const tile = /** @type {HTMLElement} */ (document.getElementById(id)), r = tile.getBoundingClientRect();
          return !tile.offsetWidth || [...tile.querySelectorAll('button,canvas,.pz-ft,svg.dm,.flap i,.wlbl-row')].some(k => { const q = k.getBoundingClientRect(); return q.width > 0 && (q.right > r.right + 1 || q.bottom > r.bottom + 1); });
        });
        const boxes = tiles.map(e => ({ x: e.offsetLeft, y: e.offsetTop, w: e.offsetWidth, h: e.offsetHeight, about: e.matches('.s32') }));
        const limit = Math.min(...boxes.filter(b => b.about).map(b => b.y));
        const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').map(parseFloat);
        const gap = parseFloat(getComputedStyle(grid).columnGap) || 0;
        const left = Math.min(...boxes.map(b => b.x)), top = Math.min(...boxes.map(b => b.y));
        const holes = [];
        let x = left;
        for (const c of cols) {
          for (let y = top + 20; y < limit - 20; y += 40) {
            const px = x + c / 2;
            if (!boxes.some(b => px >= b.x && px <= b.x + b.w && y >= b.y - gap && y <= b.y + b.h + gap)) holes.push([Math.round(px), y]);
          }
          x += c + gap;
        }
        return { spill, holes: holes.slice(0, 5), scroll: document.documentElement.scrollWidth - innerWidth };
      });
      expect(res.spill).toEqual([]);
      expect(res.holes).toEqual([]);
      expect(res.scroll).toBeLessThanOrEqual(0);
    });
  }
});
