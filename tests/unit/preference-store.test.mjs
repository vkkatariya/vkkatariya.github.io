import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loadInlineScript } from './_loader.mjs';

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    dump: () => Object.fromEntries(map),
  };
}

function throwingStorage() {
  return {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('blocked'); },
  };
}

describe('PreferenceStore (Candidate 6)', () => {
  const { createPreferenceStore } = loadInlineScript('glass-restore');

  it('returns safe defaults on empty, corrupt, and throwing storage', () => {
    for (const store of [
      createPreferenceStore(null),
      createPreferenceStore(throwingStorage()),
      createPreferenceStore(memoryStorage({
        'vk-theme': 'sepia',
        'vk-glass': '{bad json',
        'vk-tetris': '-5',
        'cs-roadmap-progress': '[1,2]',
        'pf-search-recent': '{"not":"array"}',
      })),
    ]) {
      assert.equal(store.getTheme(), 'dark');
      assert.deepEqual(store.getGlass(), { gl: 'on', gls: 'light', glb: 'glow' });
      assert.equal(store.getTetrisBest(), 0);
      assert.deepEqual(store.getProgress(), {});
      assert.deepEqual(store.getRecentSearches(), []);
      assert.equal(store.getSound(), false);
    }
  });

  it('validates glass allowlists and patches partially without scraping DOM', () => {
    const s = memoryStorage();
    const prefs = createPreferenceStore(s);
    assert.deepEqual(prefs.setGlass({ gls: 'strong' }), { gl: 'on', gls: 'strong', glb: 'glow' });
    assert.deepEqual(prefs.setGlass({ gls: 'huge', glb: 'shapes' }), { gl: 'on', gls: 'light', glb: 'shapes' });
    assert.deepEqual(JSON.parse(s.dump()['vk-glass']), { gl: 'on', gls: 'light', glb: 'shapes' });
  });

  it('clamps vk-tetris to non-negative integers and persists recent searches (max 5, deduped)', () => {
    const prefs = createPreferenceStore(memoryStorage());
    assert.equal(prefs.setTetrisBest(-12), 0);
    assert.equal(prefs.setTetrisBest(7.9), 7);
    assert.equal(prefs.getTetrisBest(), 7);

    prefs.addRecentSearch('a'); // < 2 chars ignored
    for (const q of ['docker', 'c++', 'rust', 'linux', 'sql', 'c++', 'git']) prefs.addRecentSearch(q);
    assert.deepEqual(prefs.getRecentSearches(), ['git', 'c++', 'sql', 'linux', 'rust']);
  });

  it('filters roadmap progress to strict true entries', () => {
    const prefs = createPreferenceStore(memoryStorage({
      'cs-roadmap-progress': JSON.stringify({ '1': true, '2': false, '3': 'yes' }),
    }));
    assert.deepEqual(prefs.getProgress(), { '1': true });
  });

  it('persists vk-sound as "1"/"0" and defaults false for any non-"1" value', () => {
    const s = memoryStorage({ 'vk-sound': 'yes' });
    const prefs = createPreferenceStore(s);
    assert.equal(prefs.getSound(), false);
    assert.equal(prefs.setSound(true), true);
    assert.equal(s.dump()['vk-sound'], '1');
    assert.equal(prefs.getSound(), true);
    assert.equal(prefs.setSound(false), false);
    assert.equal(s.dump()['vk-sound'], '0');
    assert.equal(prefs.getSound(), false);
  });

  it('validates assistant outfit, fur tier, and session hello state safely', () => {
    const local = memoryStorage({ 'vk-outfit': 'cowboy', 'vk-fur': 'ultra' });
    const session = memoryStorage();
    const prefs = createPreferenceStore(local, session);
    assert.equal(prefs.getOutfit(), 'captain');
    assert.equal(prefs.setOutfit('dev'), 'dev');
    assert.equal(local.dump()['vk-outfit'], 'dev');
    assert.equal(prefs.setOutfit('pirate'), 'none');

    assert.equal(prefs.getFur(), 'lite');
    assert.equal(prefs.setFur('rich'), 'rich');
    assert.equal(local.dump()['vk-fur'], 'rich');
    assert.equal(prefs.setFur('invalid'), 'lite');

    assert.equal(prefs.hasSeenHello(), false);
    assert.equal(prefs.markHelloSeen(), true);
    assert.equal(session.dump()['vk-hello'], '1');
    assert.equal(prefs.hasSeenHello(), true);

    // Blocked or absent session storage never throws
    const blocked = createPreferenceStore(throwingStorage(), throwingStorage());
    assert.equal(blocked.getOutfit(), 'none');
    assert.equal(blocked.getFur(), 'lite');
    assert.equal(blocked.hasSeenHello(), false);
    assert.equal(blocked.markHelloSeen(), true);
  });
});
