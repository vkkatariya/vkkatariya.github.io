import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loadInlineScript } from './_loader.mjs';

describe('BlocksGame and PongGame (Candidate 5)', () => {
  const { createBlocksGame, createPongGame } = loadInlineScript('vk-core');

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
});
