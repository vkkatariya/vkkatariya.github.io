import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadInlineScript } from './_loader.mjs';

const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

function prefsWith(sound) {
  let on = sound;
  return { getSound: () => on, setSound: v => { on = Boolean(v); return on; }, saved: () => on };
}

function createRecordingSynth() {
  const synth = {
    calls: [],
    unlocks: 0,
    ready: () => true,
    unlock() { synth.unlocks++; },
    play(name, arg) { synth.calls.push(arg === undefined ? [name] : [name, arg]); },
  };
  return synth;
}

describe('Sound board (policy) with a recording synth', () => {
  const { createSoundBoard, Sound } = loadInlineScript('vk-core');
  const build = (over = {}) => {
    const synth = createRecordingSynth();
    let t = 1000;
    const clock = { advance: ms => { t += ms; } };
    const board = createSoundBoard({ prefs: prefsWith(false), synth, now: () => t, hidden: () => false, ...over });
    return { board, synth, clock };
  };

  it('is off by default: nothing plays and the engine is never unlocked', () => {
    const { board, synth } = build();
    assert.equal(board.isOn(), false);
    board.unlock();
    assert.equal(board.play('tmove'), false);
    assert.deepEqual([synth.calls, synth.unlocks], [[], 0]);
  });

  it('turning it on saves the choice, unlocks the engine, plays the confirmation and tells subscribers', () => {
    const prefs = prefsWith(false);
    const { board, synth } = build({ prefs });
    const seen = [];
    board.subscribe(on => seen.push(on));
    assert.equal(board.set(true), true);
    assert.equal(prefs.saved(), true);
    assert.equal(synth.unlocks, 1);
    assert.deepEqual(synth.calls.map(c => c[0]), ['soundon']);
    assert.deepEqual(seen, [true]);
    board.toggle();
    assert.equal(prefs.saved(), false);
    assert.deepEqual(seen, [true, false]);
  });

  it('starts on when the saved preference says so', () => {
    const { board } = build({ prefs: prefsWith(true) });
    assert.equal(board.isOn(), true);
  });

  it('throttles repeats of one sound but not different sounds', () => {
    const { board, synth, clock } = build({ prefs: prefsWith(true) });
    assert.equal(board.play('tmove'), true);
    assert.equal(board.play('tmove'), false, 'too soon after the last one');
    assert.equal(board.play('trot'), true, 'another sound is unaffected');
    clock.advance(80);
    assert.equal(board.play('tmove'), true);
    assert.deepEqual(synth.calls.map(c => c[0]), ['tmove', 'trot', 'tmove']);
  });

  it('stays silent while the page is hidden, for unknown names, and when the engine is not ready', () => {
    let hidden = true;
    const { board, synth } = build({ prefs: prefsWith(true), hidden: () => hidden });
    assert.equal(board.play('tmove'), false);
    hidden = false;
    assert.equal(board.play('not-a-sound'), false);
    synth.ready = () => false;
    assert.equal(board.play('tmove'), false);
    assert.deepEqual(synth.calls, []);
  });

  it('passes the argument through (line clears play longer for more lines)', () => {
    const { board, synth } = build({ prefs: prefsWith(true) });
    board.play('tline', 3);
    assert.deepEqual(synth.calls, [['tline', 3]]);
  });

  it('every sound the page asks for is in the vocabulary', () => {
    const asked = new Set();
    for (const m of html.matchAll(/\bsfx\('([a-z]+)'/g)) asked.add(m[1]);
    for (const m of html.matchAll(/onEvent\('([a-z]+)'/g)) asked.add(m[1]);
    assert.ok(asked.size >= 15, `found ${asked.size} sound names in the page`);
    for (const name of asked) assert.ok(Sound.EVENTS.includes(name), `"${name}" is played but not in Sound.EVENTS`);
  });

  it('the WebAudio adapter has a voice for every sound in the vocabulary', () => {
    const { createWebAudioSynth } = loadInlineScript('sfx-js');
    const voices = createWebAudioSynth({}).voices;
    for (const name of Sound.EVENTS) assert.ok(voices.includes(name), `no voice for "${name}"`);
    for (const name of voices) assert.ok(Sound.EVENTS.includes(name), `voice "${name}" is never asked for`);
  });
});
