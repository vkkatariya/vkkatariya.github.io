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
