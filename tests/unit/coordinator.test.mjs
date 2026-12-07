import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loadInlineScript } from './_loader.mjs';

describe('Deep Navigation and Overlay Manager (Pass 3)', () => {
  const { createNavigation, createOverlayManager } = loadInlineScript('vk-core');

  describe('Navigation', () => {
    it('resolves initial and empty hashes, syncs hash, and ignores unknown hashes on hashchange', () => {
      let currentHash = '';
      const pushed = [];
      let onHashCb = null;
      const events = [];
      const nav = createNavigation({
        routes: ['home', 'projects', 'roadmap', 'about', 'me'],
        initial: 'home',
        hashAdapter: {
          getHash: () => currentHash,
          pushHash: id => pushed.push(id),
          onHashChange: fn => { onHashCb = fn; },
        },
      });
      nav.subscribe((id, prev, opts) => events.push({ id, prev, opts }));
      assert.equal(nav.start(), 'home');
      assert.equal(nav.navigate('nope'), false);
      assert.equal(nav.navigate('projects', { syncHash: true }), true);
      assert.deepEqual(pushed, ['projects']);
      onHashCb('#about');
      assert.equal(nav.getCurrent(), 'about');
      onHashCb('#unknown-anchor');
      assert.equal(nav.getCurrent(), 'about');
      assert.equal(events[0].id, 'home');
      assert.equal(events[1].id, 'projects');
      assert.equal(events[2].id, 'about');
    });

    it('suppresses scrollTop whenever scrollTo is set and runs follow-ups after settle or immediately on same route', () => {
      const settled = [];
      const seenOpts = [];
      const nav = createNavigation({
        routes: ['home', 'projects', 'roadmap'],
        initial: 'home',
        settle: fn => settled.push(fn),
      });
      nav.subscribe((id, prev, opts) => seenOpts.push(opts));

      const log = [];
      assert.equal(nav.navigate('projects', { scrollTo: 'finance-buddy' }, () => log.push('scrolled')), true);
      assert.equal(seenOpts[0].scrollTop, false);
      assert.deepEqual(log, []);
      assert.equal(settled.length, 1);
      settled[0]();
      assert.deepEqual(log, ['scrolled']);

      // Same page skips subscriber re-notification and runs follow-up synchronously
      nav.navigate('projects', { scrollTo: 'homelab' }, () => log.push('same-page'));
      assert.equal(seenOpts.length, 1);
      assert.deepEqual(log, ['scrolled', 'same-page']);
    });
  });

  describe('OverlayManager', () => {
    const fakeEl = (name, extra = {}) => ({
      name,
      inert: true,
      hidden: true,
      classes: new Set(),
      classList: {
        add(c) { this._owner.classes.add(c); },
        remove(c) { this._owner.classes.delete(c); },
      },
      contains(target) { return this.children ? this.children.includes(target) : target === this; },
      focused: 0,
      focus() { this.focused++; active = this; },
      ...extra,
    });
    let active = null;

    function buildEnv() {
      const locks = [];
      active = null;
      const mgr = createOverlayManager({
        onLockChange: locked => locks.push(locked),
        contains: (box, el) => box.contains(el),
        isAttached: el => el.attached !== false,
        activeElement: () => active,
        focus: el => el.focus(),
      });
      return { mgr, locks };
    }

    it('enforces symmetric Tab/Shift+Tab trapping including focus outside the container and attached-only opener restore', () => {
      const { mgr, locks } = buildEnv();
      const opener = { name: 'btn', attached: true, focused: 0, focus() { this.focused++; active = this; } };
      const first = fakeEl('close');
      const last = fakeEl('link');
      const modal = {
        inert: true,
        classes: new Set(),
        classList: { add(c) { modal.classes.add(c); }, remove(c) { modal.classes.delete(c); } },
        contains: el => el === modal || el === first || el === last,
      };
      mgr.register('modal', {
        el: modal,
        inertOnClose: true,
        openClass: 'open',
        trapFocus: true,
        getFocusable: () => [first, last],
        initialFocus: () => first,
      });

      mgr.open('modal', opener);
      assert.equal(modal.inert, false);
      assert.equal(modal.classes.has('open'), true);
      assert.equal(active, first);
      assert.deepEqual(locks, [true]);

      // Forward Tab from outside container moves focus inside to first (regression for modal forward-Tab leak)
      active = opener;
      mgr.handleKeydown({ key: 'Tab', shiftKey: false, preventDefault() {} });
      assert.equal(active, first);

      // Backward Tab from first wraps to last; forward Tab from last wraps to first
      mgr.handleKeydown({ key: 'Tab', shiftKey: true, preventDefault() {} });
      assert.equal(active, last);
      mgr.handleKeydown({ key: 'Tab', shiftKey: false, preventDefault() {} });
      assert.equal(active, first);

      // Detached opener is not focused when closed
      opener.attached = false;
      mgr.close('modal');
      assert.equal(modal.inert, true);
      assert.equal(opener.focused, 0);
      assert.deepEqual(locks, [true, false]);

      // Attached opener IS restored when closing top overlay; closing non-top does not steal focus
      opener.attached = true;
      mgr.open('modal', opener);
      const topOpener = fakeEl('topOpener');
      const topSurface = fakeEl('topSurface');
      mgr.register('topSurface', { el: topSurface });
      mgr.open('topSurface', topOpener);
      mgr.close('modal');
      assert.equal(opener.focused, 0);
      mgr.close('topSurface');
      assert.equal(topOpener.focused, 1);

      mgr.open('modal', opener);
      mgr.handleKeydown({ key: 'Escape', preventDefault() {} });
      assert.equal(opener.focused, 1);
    });

    it('blocks lower shortcuts like Ctrl+K while a blocking overlay is top-most', () => {
      const { mgr, locks } = buildEnv();
      let openedSearch = 0;
      let blockerDismissed = 0;
      mgr.addShortcut({
        match: e => (e.key === 'k' || e.key === 'K') && e.ctrlKey,
        run: () => { openedSearch++; },
      });
      mgr.register('blocker', {
        blocksLowerShortcuts: true,
        onKeydown: e => {
          if (e.ctrlKey || e.metaKey) return true;
          blockerDismissed++;
          mgr.close('blocker');
          return true;
        },
      });
      mgr.open('blocker', null);
      assert.equal(mgr.isBlockingShortcuts(), true);
      mgr.handleKeydown({ key: 'k', ctrlKey: true, preventDefault() {} });
      assert.equal(openedSearch, 0);
      assert.equal(blockerDismissed, 0);

      mgr.handleKeydown({ key: ' ', preventDefault() {} });
      assert.equal(blockerDismissed, 1);
      assert.equal(mgr.topId(), null);
      assert.deepEqual(locks, [true, false]);

      mgr.handleKeydown({ key: 'k', ctrlKey: true, preventDefault() {} });
      assert.equal(openedSearch, 1);

      // Blocking overlay without custom Escape handler still closes on Escape
      mgr.register('escBlocker', { blocksLowerShortcuts: true });
      mgr.open('escBlocker', null);
      mgr.handleKeydown({ key: 'Escape', preventDefault() {} });
      assert.equal(mgr.topId(), null);
    });
  });
});
