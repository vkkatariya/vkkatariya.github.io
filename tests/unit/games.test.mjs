import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loadInlineScript } from './_loader.mjs';

describe('BlocksGame, PongGame, DragTracker, and WidgetHost (Pass 3)', () => {
  const { createBlocksGame, createPongGame, createBlocksDragTracker, createWidgetHost } = loadInlineScript('vk-core');

  it('BlocksGame clears a line with two 4-wide pieces, persists best, rotates, and detects game over', () => {
    const saved = [];
    const events = [];
    const game = createBlocksGame({ rng: () => 0, best: 0, onBestChange: (b) => saved.push(b), onEvent: (n, a) => events.push(a !== undefined ? `${n}:${a}` : n) });
    assert.equal(game.start(), true);
    assert.equal(game.getSnapshot().state, 'playing');

    // Two 4-wide horizontal pieces fill row 13 (cols 0..3 and 4..7)
    game.move(-2); game.drop();
    game.move(2); game.drop();
    assert.equal(game.getSnapshot().lines, 1);
    assert.equal(game.getSnapshot().best, 1);
    assert.deepEqual(saved, [1]);

    // Rotate upright
    assert.equal(game.rotate(), true);
    assert.equal(game.getSnapshot().piece.m[0].length, 1);

    // Fill remaining rows until game over, then restart resets lines
    for (let i = 0; i < 20 && game.getSnapshot().state === 'playing'; i++) game.drop();
    assert.equal(game.getSnapshot().state, 'over');
    assert.ok(events.includes('tstart'));
    assert.ok(events.includes('tmove'));
    assert.ok(events.includes('tdrop'));
    assert.ok(events.includes('tline:1'));
    assert.ok(events.includes('trot'));
    assert.ok(events.includes('tover'));
    assert.equal(game.start(), true);
    assert.equal(game.getSnapshot().lines, 0);
  });

  it('PongGame pauses/resumes, bounces walls, and ends at first to 5', () => {
    const events = [];
    const pong = createPongGame({ rng: () => 0.5, winScore: 5, onEvent: (n) => events.push(n) });
    assert.equal(pong.start(), true);
    assert.equal(pong.getSnapshot().state, 'playing');

    // Step several frames safely
    for (let i = 0; i < 5; i++) pong.step(0.016, 200, 300);
    assert.equal(pong.pause(), true);
    assert.equal(pong.getSnapshot().state, 'paused');
    assert.equal(pong.start(), true);

    // Park player paddle in corner so ball misses and CPU reaches winScore (5)
    pong.setPlayer(0.05, 200);
    for (let i = 0; i < 600 && pong.getSnapshot().state === 'playing'; i++) {
      pong.step(0.033, 200, 300);
    }
    const snap = pong.getSnapshot();
    assert.equal(snap.state, 'over');
    assert.equal(snap.score[0], 5);
    assert.equal(snap.msg, 'cpu wins · again?');
    assert.ok(events.includes('pstart'));
    assert.ok(events.includes('pmiss'));
    assert.ok(events.includes('plose'));
  });

  it('PongGame never steps backwards on a negative frame time (first rAF timestamp can precede start)', () => {
    const pong = createPongGame({ rng: () => 0.5 });
    pong.start();
    const before = pong.getSnapshot().ball;
    pong.step(-0.05, 200, 300);
    const after = pong.getSnapshot().ball;
    assert.equal(after.x, before.x);
    assert.equal(after.y, before.y);
  });

  it('BlocksDragTracker classifies fresh start, horizontal step moves, swipe-down drop, and tap rotate', () => {
    const drag = createBlocksDragTracker();
    drag.down(100, 100, true);
    assert.equal(drag.up(102, 101, 12), 'start');

    drag.down(100, 100, false);
    assert.deepEqual(drag.move(126, 12), [1, 1]);
    assert.equal(drag.up(126, 102, 12), 'none', 'moved horizontally so not a tap rotate');

    drag.down(100, 100, false);
    assert.equal(drag.up(102, 145, 12), 'drop');

    drag.down(100, 100, false);
    assert.equal(drag.up(101, 102, 12), 'rotate');
  });

  it('WidgetHost pauses all timed widgets when leaving Home or hidden, resumes on return, and propagates Appearance redraws', () => {
    let fireRoute, fireVis, fireApp;
    let home = true, hidden = false;
    const host = createWidgetHost({
      isHome: () => home,
      isHidden: () => hidden,
      onRoute: fn => { fireRoute = fn; },
      onVisibility: fn => { fireVis = fn; },
      onAppearance: fn => { fireApp = fn; },
    });
    const log = [];
    const blocks = host.register('blocks', {
      interactive: true,
      pause: () => log.push('pause:blocks'),
      redraw: () => log.push('redraw:blocks'),
    });
    const clock = host.register('clock', {
      interactive: false,
      pause: () => log.push('pause:clock'),
      resume: () => log.push('resume:clock'),
    });
    const eyes = host.register('eyes', {
      interactive: false,
      pause: () => log.push('pause:eyes'),
      resume: () => log.push('resume:eyes'),
      redraw: () => log.push('redraw:eyes'),
    });
    host.register('pong', { interactive: true, pause: () => log.push('pause:pong') });

    blocks.notifyPlay();
    assert.deepEqual(log, ['pause:pong'], 'mutual exclusion pauses interactive siblings only');
    log.length = 0;

    home = false; fireRoute('projects');
    assert.equal(host.isActive(), false);
    assert.deepEqual(log, ['pause:blocks', 'pause:clock', 'pause:eyes', 'pause:pong']);
    log.length = 0;

    home = true; fireRoute('home');
    assert.equal(host.isActive(), true);
    assert.deepEqual(log, ['resume:clock', 'resume:eyes']);
    log.length = 0;

    hidden = true; fireVis(true);
    assert.equal(host.isActive(), false);
    assert.deepEqual(log, ['pause:blocks', 'pause:clock', 'pause:eyes', 'pause:pong']);
    log.length = 0;

    fireApp();
    assert.deepEqual(log, ['redraw:blocks', 'redraw:eyes']);
  });
});
