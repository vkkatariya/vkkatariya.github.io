// @ts-check
// Shared set-up for the e2e specs: the one place that knows how to visit the SPA, change page, pre-set the
// theme, block storage, wait for a page to settle and resolve a CSS colour. Specs state intent only.
import { expect } from '@playwright/test';

export const SPA = '/prototypes/portfolio-combined.html';

/** Run before the page's own scripts: make localStorage throw, like a browser with storage blocked. */
export function blockStorage(page, { session = false } = {}) {
  return page.addInitScript(withSession => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });
    if (withSession) Object.defineProperty(window, 'sessionStorage', { get() { throw new Error('blocked'); } });
  }, session);
}

/** Start the next page load in the given theme. */
export function presetTheme(page, theme) {
  return page.addInitScript(t => { try { localStorage.setItem('vk-theme', t); } catch (e) { /* blocked storage */ } }, theme);
}

/** Show a page the way the app does (not by clicking a link that may be hidden) and wait until it is active. */
export async function goToPage(page, id) {
  await page.evaluate(p => window.showPage(p), id);
  await expect(page.locator('#pg-' + id)).toHaveClass(/active/);
}

/**
 * Wait until the visible page has finished easing in: it is marked visible and no finite animation or
 * transition is still running (looping animations are ignored). Replaces fixed sleeps after navigation.
 */
export function settled(page) {
  return page.evaluate(async () => {
    // Only animations that are still going on the page's own clock count: finished ones that keep their end
    // state (fill: forwards) and scroll-driven ones (which never "finish") would otherwise wait forever.
    const running = () => document.getAnimations().filter(a => {
      const t = a.effect && a.effect.getComputedTiming();
      return a.timeline === document.timeline && t && t.iterations !== Infinity && (a.playState === 'running' || a.pending);
    });
    const frame = () => new Promise(r => requestAnimationFrame(() => r(undefined)));
    const until = Date.now() + 3000; // never hang a test on a stubborn animation
    for (;;) {
      await frame(); // always yield to the renderer, so animations can progress
      const shown = document.querySelector('.page.active');
      if (shown && shown.classList.contains('page-visible') && !running().length) break;
      if (Date.now() > until) break;
    }
    await frame();
  });
}

/** The computed rgb() of any CSS colour value, such as 'var(--c-projects)'. */
export function resolveColour(page, value) {
  return page.evaluate(v => {
    const probe = document.createElement('i');
    probe.style.color = v;
    document.body.append(probe);
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  }, value);
}
