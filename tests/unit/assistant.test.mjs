import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loadInlineScript } from './_loader.mjs';

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    dump: () => Object.fromEntries(map),
  };
}

describe('Assistant (deep module in vk-core)', () => {
  const { createAssistant, Catalog } = loadInlineScript('vk-core');
  const { createPreferenceStore } = loadInlineScript('glass-restore');

  it('derives project counts and highlights dynamically from Catalog.PROJECTS', () => {
    const asst = createAssistant({ projects: Catalog.PROJECTS });
    const reply = asst.ask('What has he built?');
    assert.ok(reply.text.startsWith(`${Catalog.PROJECTS.length} projects shipped.`));
    assert.ok(reply.text.includes(Catalog.PROJECTS[0].title));
    assert.ok(asst.chip(0).text.startsWith(`${Catalog.PROJECTS.length} projects shipped`));

    const custom = createAssistant({
      projects: [...Catalog.PROJECTS, { id: 'extra', title: 'HyperNode' }],
    });
    assert.ok(custom.ask('projects').text.startsWith(`${Catalog.PROJECTS.length + 1} projects shipped.`));
    assert.ok(custom.chip(0).text.startsWith(`${Catalog.PROJECTS.length + 1} projects shipped`));
  });

  it('uses injected clock seam for time queries and gives honest unknown or ELIZA fallbacks', () => {
    const asst = createAssistant({ now: () => '14:37' });
    assert.equal(asst.ask('what time is it?').text, 'It is 14:37 where you are.');
    assert.ok(asst.ask("I'm debugging a kernel").text.startsWith('How long have you been debugging a kernel?'));
    assert.ok(asst.ask('blah quokka blah').text.includes('I do not have a script for that yet'));
    assert.ok(asst.ask('Tell me about Finance Buddy').text.includes('993'));
    assert.ok(asst.ask('Tell me about the homelab').text.includes('Proxmox'));
  });

  it('never repeats the same reaction gesture back-to-back across replies, chips, and outfits', () => {
    const prefs = createPreferenceStore(memoryStorage(), memoryStorage());
    // Constant rng (always index 0) proves anti-repeat filtering is enforced by the module itself
    const asst = createAssistant({ prefs, rng: () => 0 });
    const seq = [
      asst.ask('What has he built?').reaction,
      asst.ask('What has he built?').reaction,
      asst.ask('What has he built?').reaction,
      asst.chip(0).reaction,
      asst.chip(0).reaction,
      asst.setOutfit('captain', true).reaction,
      asst.setOutfit('dev', true).reaction,
      asst.ask('unknown thing').reaction,
      asst.ask('unknown thing').reaction,
    ];
    for (let i = 1; i < seq.length; i++) {
      assert.notEqual(seq[i], seq[i - 1], `repeated gesture "${seq[i]}" at step ${i}`);
    }
  });

  it('validates and persists outfits through Preference Store and resolves fur tier priority', () => {
    const local = memoryStorage({ 'vk-fur': 'rich' });
    const prefs = createPreferenceStore(local, memoryStorage());
    const asst = createAssistant({ prefs });

    assert.equal(asst.getOutfit(), 'none');
    // Non-user sync normalizes without persisting or picking a reaction
    const synced = asst.setOutfit('cowboy', false);
    assert.equal(synced.id, 'captain');
    assert.equal(synced.thumb, 'assets/husky/outfit-captain.webp');
    assert.equal(synced.reaction, null);
    assert.equal(local.dump()['vk-outfit'], undefined);

    // User pick persists through Preference Store and returns a reaction
    const picked = asst.setOutfit('cowboy', true);
    assert.equal(picked.id, 'captain');
    assert.ok(picked.reaction);
    assert.equal(prefs.getOutfit(), 'captain');

    // Invalid outfit falls back to none
    assert.equal(asst.setOutfit('pirate', true).id, 'none');

    // Query string overrides Preference Store for fur tier
    assert.equal(asst.resolveFur(''), 'rich');
    assert.equal(asst.resolveFur('?fur=lite'), 'lite');
    assert.equal(asst.resolveFur('?fur=bogus'), 'rich');
  });

  it('evaluates hello gate cleanly across reduced motion, session, route, and scroll conditions', () => {
    const asst = createAssistant();
    const ok = { reducedMotion: false, seen: false, scrollY: 0, chatOpen: false, onHome: true, hash: '' };
    assert.equal(asst.shouldPlayHello(ok), true);
    assert.equal(asst.shouldPlayHello({ ...ok, hash: '#home' }), true);
    assert.equal(asst.shouldPlayHello({ ...ok, reducedMotion: true }), false);
    assert.equal(asst.shouldPlayHello({ ...ok, seen: true }), false);
    assert.equal(asst.shouldPlayHello({ ...ok, scrollY: 120 }), false);
    assert.equal(asst.shouldPlayHello({ ...ok, chatOpen: true }), false);
    assert.equal(asst.shouldPlayHello({ ...ok, onHome: false }), false);
    assert.equal(asst.shouldPlayHello({ ...ok, hash: '#projects' }), false);
  });

  it('sources contact links from Catalog.CONTACT', () => {
    const asst = createAssistant({ contact: { email: 'test@example.com', github: 'https://github.com/tester', githubUser: 'tester' } });
    const reply = asst.ask('how to contact');
    assert.ok(reply.text.includes('tester'));
    assert.ok(reply.links.some(l => l.h === 'mailto:test@example.com'));
    assert.ok(reply.links.some(l => l.h === 'https://github.com/tester'));
  });
});

describe('HuskyLoader (deep module in vk-core)', () => {
  const { createHuskyLoader } = loadInlineScript('vk-core');

  it('never fetches the bundle when WebGL capability probe returns false', () => {
    let probes = 0, loads = 0, unavail = 0, ready = 0;
    const loader = createHuskyLoader({
      probeWebGL: () => { probes++; return false; },
      loadScript: cb => { loads++; cb(); },
      onReady: () => { ready++; },
      onUnavailable: () => { unavail++; },
    });
    assert.equal(loader.state(), 'idle');
    assert.equal(loader.request(false), 'unavailable');
    assert.equal(loader.request(false), 'unavailable');
    assert.deepEqual({ probes, loads, unavail, ready }, { probes: 1, loads: 0, unavail: 1, ready: 0 });
  });

  it('fetches the bundle at most once when GPU is available and boots immediately when factory exists', () => {
    let probes = 0, loads = 0, ready = 0, done = null;
    const loader = createHuskyLoader({
      probeWebGL: soft => { probes++; return soft; },
      loadScript: cb => { loads++; done = cb; },
      onReady: () => { ready++; },
    });
    assert.equal(loader.request(true), 'loading');
    assert.equal(loader.request(true), 'loading');
    assert.deepEqual({ probes, loads, ready }, { probes: 1, loads: 1, ready: 0 });
    done();
    assert.equal(loader.state(), 'ready');
    assert.equal(ready, 1);

    // Pre-stubbed factory skips both probe and script fetch
    let stubProbes = 0, stubLoads = 0, stubReady = 0;
    const stubLoader = createHuskyLoader({
      hasFactory: () => true,
      probeWebGL: () => { stubProbes++; return true; },
      loadScript: cb => { stubLoads++; cb(); },
      onReady: () => { stubReady++; },
    });
    assert.equal(stubLoader.request(false), 'ready');
    assert.deepEqual({ stubProbes, stubLoads, stubReady }, { stubProbes: 0, stubLoads: 0, stubReady: 1 });
  });
});
