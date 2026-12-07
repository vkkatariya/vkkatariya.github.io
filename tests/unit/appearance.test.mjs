import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loadInlineScript } from './_loader.mjs';

// Stand-ins: a root element with just what Appearance may touch, and a Preference Store over a Map.
function fakeRoot() {
  const classes = new Set(), attrs = {};
  return {
    classes, attrs,
    classList: { add: c => classes.add(c), remove: c => classes.delete(c), contains: c => classes.has(c) },
    setAttribute: (k, v) => { attrs[k] = String(v); },
    getAttribute: k => (k in attrs ? attrs[k] : null),
  };
}
function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return { getItem: k => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), map };
}
const blockedStorage = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };

describe('Appearance (the one writer of theme and glass onto the root)', () => {
  const { createPreferenceStore, createAppearance } = loadInlineScript('glass-restore');
  const build = (storage, env = {}) => {
    const root = fakeRoot(), metas = [{ content: '' }, { content: '' }];
    const prefs = createPreferenceStore(storage);
    const appearance = createAppearance(prefs, root, { metas: () => metas, ...env });
    return { root, metas, prefs, appearance };
  };

  it('restore() paints the saved theme, glass attributes and theme-color metas', () => {
    const { root, metas, appearance } = build(memoryStorage({ 'vk-theme': 'light', 'vk-glass': JSON.stringify({ gl: 'off', gls: 'strong', glb: 'shapes' }) }));
    appearance.restore();
    assert.equal(root.classes.has('light'), true);
    assert.deepEqual(root.attrs, { 'data-gl': 'off', 'data-gls': 'strong', 'data-glb': 'shapes' });
    assert.deepEqual(metas.map(m => m.content), ['#ECECEC', '#ECECEC']);
  });

  it('defaults to dark with the default glass when nothing is saved', () => {
    const { root, metas, appearance } = build(memoryStorage());
    appearance.restore();
    assert.equal(root.classes.has('light'), false);
    assert.deepEqual(root.attrs, { 'data-gl': 'on', 'data-gls': 'light', 'data-glb': 'glow' });
    assert.deepEqual(metas.map(m => m.content), ['#1B1C1D', '#1B1C1D']);
  });

  it('toggleTheme flips the class, the metas and the saved choice together', () => {
    const storage = memoryStorage();
    const { root, metas, appearance } = build(storage);
    appearance.restore();
    assert.equal(appearance.toggleTheme(), 'light');
    assert.equal(root.classes.has('light'), true);
    assert.equal(storage.map.get('vk-theme'), 'light');
    assert.deepEqual(metas.map(m => m.content), ['#ECECEC', '#ECECEC']);
    assert.equal(appearance.toggleTheme(), 'dark');
    assert.equal(root.classes.has('light'), false);
    assert.equal(storage.map.get('vk-theme'), 'dark');
  });

  it('toggleTheme works as a detached callback (no reliance on `this`)', () => {
    const { appearance } = build(memoryStorage());
    appearance.restore();
    const toggle = appearance.toggleTheme;
    assert.equal(toggle(), 'light');
    assert.equal(toggle(), 'dark');
  });

  it('setGlass changes only what was named, writes root attributes and saves', () => {
    const storage = memoryStorage();
    const { root, appearance } = build(storage);
    appearance.restore();
    appearance.setGlass({ gls: 'strong' });
    appearance.setGlass({ glb: 'plain' });
    assert.deepEqual(appearance.state().glass, { gl: 'on', gls: 'strong', glb: 'plain' });
    assert.deepEqual(root.attrs, { 'data-gl': 'on', 'data-gls': 'strong', 'data-glb': 'plain' });
    assert.deepEqual(JSON.parse(storage.map.get('vk-glass')), { gl: 'on', gls: 'strong', glb: 'plain' });
  });

  it('ignores values it does not know', () => {
    const { appearance } = build(memoryStorage());
    appearance.restore();
    appearance.setGlass({ gls: 'neon', zzz: 'x' });
    assert.equal(appearance.state().glass.gls, 'light');
  });

  it('keeps working in memory when storage is blocked', () => {
    const { root, appearance } = build(blockedStorage);
    appearance.restore();
    assert.equal(appearance.toggleTheme(), 'light');
    assert.equal(root.classes.has('light'), true);
    assert.equal(appearance.toggleTheme(), 'dark');
    appearance.setGlass({ gls: 'medium' });
    appearance.setGlass({ glb: 'plain' });
    assert.deepEqual(appearance.state().glass, { gl: 'on', gls: 'medium', glb: 'plain' }, 'the first change is not forgotten');
  });

  it('state() reports what controls should render, including whether glass can be shown', () => {
    const on = build(memoryStorage(), { glassSupported: () => true }).appearance;
    const off = build(memoryStorage(), { glassSupported: () => false }).appearance;
    assert.equal(on.state().glassAvailable, true);
    assert.equal(off.state().glassAvailable, false);
    assert.equal(build(memoryStorage()).appearance.state().glassAvailable, true, 'available unless the environment says otherwise');
  });

  it('syncMeta() applies the colour to metas that appeared after restore()', () => {
    const metas = [];
    const root = fakeRoot();
    const appearance = createAppearance(createPreferenceStore(memoryStorage({ 'vk-theme': 'light' })), root, { metas: () => metas });
    appearance.restore();
    metas.push({ content: '' });
    appearance.syncMeta();
    assert.equal(metas[0].content, '#ECECEC');
  });

  it('subscribe() notifies listeners on theme changes, glass changes, environment updates, and supports unsubscribe', () => {
    let fireEnv = null;
    const { appearance } = build(memoryStorage(), { watchGlass: fn => { fireEnv = fn; } });
    const seen = [];
    const off = appearance.subscribe(st => seen.push([st.theme, st.glass.gls]));
    appearance.toggleTheme();
    appearance.setGlass({ gls: 'strong' });
    fireEnv();
    assert.deepEqual(seen, [['light', 'light'], ['light', 'strong'], ['light', 'strong']]);
    off();
    appearance.setTheme('dark');
    assert.equal(seen.length, 3);
  });
});
