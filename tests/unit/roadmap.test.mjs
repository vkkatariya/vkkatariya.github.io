import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loadInlineScript } from './_loader.mjs';

// A minimal Preference Store: the same two calls the real one exposes for roadmap progress.
function memoryPrefs(initial = {}) {
  let saved = { ...initial };
  return {
    getProgress: () => ({ ...saved }),
    setProgress: map => { saved = { ...map }; return saved; },
  };
}

describe('Roadmap (topics, careers and progress)', () => {
  const { Roadmap, Catalog } = loadInlineScript('vk-core');
  const { TOPICS, CAREERS, createProgress } = Roadmap;

  it('owns the real topic and career data', () => {
    assert.ok(TOPICS.length > 0);
    assert.ok(CAREERS.length > 0);
    assert.deepEqual(TOPICS.map(t => t.id), TOPICS.map((_, i) => i + 1), 'topic ids run 1..N with no gaps');
    for (const t of TOPICS) assert.ok(t.name && t.phase && t.badgeType, `topic ${t.id} has name, phase and badge type`);
  });

  it('derives the total from the topic list instead of a hard-coded number', () => {
    assert.equal(createProgress(memoryPrefs()).total, TOPICS.length);
    assert.equal(createProgress(memoryPrefs(), TOPICS.slice(0, 3)).total, 3);
  });

  it('starts empty and reports count, total and percent', () => {
    const p = createProgress(memoryPrefs());
    assert.deepEqual(p.read(), { done: {}, count: 0, total: TOPICS.length, percent: 0 });
  });

  it('ticking and unticking a topic persists through the store and updates the view', () => {
    const prefs = memoryPrefs();
    const p = createProgress(prefs);
    const a = p.set(TOPICS[0].id, true);
    assert.equal(a.count, 1);
    assert.equal(a.done[TOPICS[0].id], true);
    assert.equal(a.percent, (1 / TOPICS.length) * 100);
    assert.deepEqual(prefs.getProgress(), { [TOPICS[0].id]: true });
    assert.equal(createProgress(prefs).read().count, 1, 'a new reader over the same store sees it (survives a reload)');
    assert.equal(p.set(TOPICS[0].id, false).count, 0);
    assert.deepEqual(prefs.getProgress(), {});
  });

  it('ignores stale ids saved by an older version, and keeps them on disk', () => {
    const prefs = memoryPrefs({ 999: true, [TOPICS[1].id]: true });
    const p = createProgress(prefs);
    assert.equal(p.read().count, 1);
    p.set(TOPICS[0].id, true);
    assert.equal(prefs.getProgress()[999], true);
  });

  it('keeps counting ticks when storage is blocked (the store forgets everything)', () => {
    const blocked = { getProgress: () => ({}), setProgress: m => m };
    const p = createProgress(blocked);
    p.set(TOPICS[0].id, true);
    assert.equal(p.set(TOPICS[1].id, true).count, 2);
    assert.equal(p.read().count, 2);
    assert.equal(p.set(TOPICS[0].id, false).count, 1);
  });

  it('picks up a tick another tab saved in the meantime instead of overwriting it', () => {
    const prefs = memoryPrefs();
    const p = createProgress(prefs);
    prefs.setProgress({ [TOPICS[2].id]: true }); // "another tab"
    p.set(TOPICS[0].id, true);
    assert.deepEqual(prefs.getProgress(), { [TOPICS[0].id]: true, [TOPICS[2].id]: true });
  });

  it('completing every topic reads 100 percent', () => {
    const p = createProgress(memoryPrefs());
    let last;
    for (const t of TOPICS) last = p.set(t.id, true);
    assert.equal(last.count, TOPICS.length);
    assert.equal(last.percent, 100);
  });

  it('search documents come from the same catalogue by default', () => {
    const docs = Catalog.buildDocs({});
    assert.equal(docs.filter(d => d.t === 'topic').length, TOPICS.length);
    assert.equal(docs.filter(d => d.t === 'path' && d.careerId != null).length, CAREERS.length);
  });
});
