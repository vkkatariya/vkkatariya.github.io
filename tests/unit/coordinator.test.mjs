import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loadInlineScript } from './_loader.mjs';

describe('Navigation & Overlay Coordinator (Candidate 1)', () => {
  const { createRouteCoordinator, createOverlayStack } = loadInlineScript('vk-core');

  it('tracks route transitions and ignores unknown routes', () => {
    const events = [];
    const coord = createRouteCoordinator({
      routes: ['home', 'projects', 'roadmap', 'about', 'me'],
      initial: 'home',
      onRoute: (id, prev, opts) => events.push({ id, prev, opts }),
    });
    assert.equal(coord.getCurrent(), 'home');
    assert.equal(coord.navigate('nope'), false);
    assert.equal(coord.navigate('projects', { scrollTop: false }), true);
    assert.equal(coord.getCurrent(), 'projects');
    assert.deepEqual(events, [{ id: 'projects', prev: 'home', opts: { scrollTop: false } }]);
  });

  describe('navigate-then-act and route subscribers', () => {
    const make = (extra = {}) => {
      const settled = [];
      const coord = createRouteCoordinator({
        routes: ['home', 'projects', 'roadmap'], initial: 'home',
        settle: fn => settled.push(fn), // the test decides when the new page is "ready"
        ...extra,
      });
      return { coord, settled };
    };

    it('runs the follow-up only after the new page has settled', () => {
      const { coord, settled } = make();
      const log = [];
      assert.equal(coord.navigate('projects', {}, () => log.push('then')), true);
      assert.deepEqual(log, [], 'not yet: the page is still being shown');
      assert.equal(settled.length, 1);
      settled[0]();
      assert.deepEqual(log, ['then']);
    });

    it('runs the follow-up at once, without re-routing, when already on that page', () => {
      const routed = [];
      const { coord, settled } = make({ onRoute: id => routed.push(id) });
      coord.navigate('projects');
      const log = [];
      coord.navigate('projects', {}, () => log.push('then'));
      assert.deepEqual(log, ['then']);
      assert.deepEqual(settled, [], 'no settling wait on the same page');
      assert.deepEqual(routed, ['projects'], 'the page was not routed a second time');
    });

    it('does not run the follow-up for an unknown route', () => {
      const { coord, settled } = make();
      const log = [];
      assert.equal(coord.navigate('nope', {}, () => log.push('then')), false);
      assert.deepEqual([log, settled], [[], []]);
    });

    it('tells every subscriber, in order, after the route changed; unsubscribe stops one', () => {
      const { coord } = make();
      const seen = [];
      coord.subscribe((id, prev) => seen.push(['a', id, prev, coord.getCurrent()]));
      const off = coord.subscribe((id) => seen.push(['b', id]));
      coord.navigate('roadmap');
      off();
      coord.navigate('home');
      assert.deepEqual(seen, [['a', 'roadmap', 'home', 'roadmap'], ['b', 'roadmap'], ['a', 'home', 'roadmap', 'home']]);
    });

    it('hands the navigation options to subscribers', () => {
      const { coord } = make();
      let got;
      coord.subscribe((id, prev, opts) => { got = opts; });
      coord.navigate('projects', { scrollTop: false });
      assert.deepEqual(got, { scrollTop: false });
    });

    it('ships the default settle (two animation frames in a browser)', () => {
      const { settle } = loadInlineScript('vk-core');
      assert.equal(typeof settle, 'function');
    });
  });

  it('stacks overlays, closes only top-most on Escape, and reference-counts scroll lock', () => {
    const locks = [];
    const closed = [];
    const stack = createOverlayStack({ onLockChange: (l) => locks.push(l) });

    const openerA = { id: 'btnA' };
    const openerB = { id: 'btnB' };
    stack.open('modal', openerA, () => { closed.push('modal'); stack.close('modal'); });
    stack.open('search', openerB, () => { closed.push('search'); stack.close('search'); });

    assert.equal(stack.topId(), 'search');
    assert.equal(stack.size(), 2);
    assert.deepEqual(locks, [true]); // locked once

    assert.equal(stack.closeTop(), true);
    assert.deepEqual(closed, ['search']);
    assert.equal(stack.topId(), 'modal');
    assert.deepEqual(locks, [true]); // still locked while modal stays open

    assert.equal(stack.closeTop(), true);
    assert.deepEqual(closed, ['search', 'modal']);
    assert.equal(stack.topId(), null);
    assert.deepEqual(locks, [true, false]); // unlocked once empty
  });
});
