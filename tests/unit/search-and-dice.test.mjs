import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadInlineScript } from './_loader.mjs';

const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

function memoryPrefs() {
  let recents = [];
  return {
    getRecentSearches: () => recents.slice(),
    addRecentSearch: q => {
      const c = String(q || '').trim();
      if (c.length >= 2) recents = [c, ...recents.filter(x => x !== c)].slice(0, 5);
      return recents;
    },
  };
}

describe('Catalog, SearchSession, and ProjectDice (Pass 3)', () => {
  const { Catalog, createSearchSession, createProjectDice, esc } = loadInlineScript('vk-core');

  const sampleTopics = [
    { id: 1, phase: 'foundation', badge: 'Essential', name: 'Programming Fundamentals', desc: 'C++ recommended', what: 'Syntax & Straße', why: ['Memory'], learn: [{ cat: 'Core', items: ['Pointers'] }], projects: [], resources: [] },
    ...Array.from({ length: 6 }, (_, i) => ({
      id: i + 2, phase: 'foundation', badge: 'Essential', name: `Docker Lab ${i + 1}`, desc: 'Containers', what: 'Docker Swarm', why: ['Ops'], learn: [], projects: [], resources: [],
    })),
  ];
  const sampleCareers = [
    { title: 'ML Engineer', tagline: 'Models & pipelines', pct: 80, csReq: ['Linear Algebra'], additional: ['PyTorch'] },
  ];

  it('keeps Catalog.PROJECTS synced with index.html project cards, numbers, and tags', () => {
    assert.equal(Catalog.PROJECTS.length, 8);
    assert.equal(/cs-number">0[1-4] \/ 04</.test(html), false, 'Case study headers must not read / 04');
    const projIndex = html.slice(html.indexOf('<div class="proj-index">'), html.indexOf('<!-- ═══════════════════════════════════════\n     CASE STUDIES'));
    for (const p of Catalog.PROJECTS) {
      assert.ok(html.includes(`id="${p.id}"`), `missing section #${p.id}`);
      assert.ok(projIndex.includes(`data-scroll="${p.id}"`), `missing index card for ${p.id}`);
      assert.ok(html.includes(`<div class="cs-number">${p.num}</div>`), `missing cs-number ${p.num}`);
      assert.ok(projIndex.includes(`<div class="pi-num">${p.num}</div>`), `missing pi-num ${p.num}`);
      const cardRe = new RegExp(`data-scroll="${p.id}"[\\s\\S]*?<div class="pi-tags">([\\s\\S]*?)<\\/div>`);
      const m = projIndex.match(cardRe);
      assert.ok(m, `missing .pi-tags block for ${p.id}`);
      const domTags = [...m[1].matchAll(/<span class="pi-tag">([^<]+)<\/span>/g)].map(x => x[1]);
      assert.deepEqual(domTags, p.tags, `static .pi-tags drifted from Catalog.PROJECTS for ${p.id}`);
    }
    const pf = Catalog.PROJECTS.find(p => p.id === 'portfolio-website');
    assert.equal(pf.tags.includes('Glassmorphism'), true);
    assert.equal(pf.tags.includes('Liquid Glass'), false);
    assert.equal(html.includes('<span class="pi-tag">Liquid Glass</span>'), false);
  });

  it('SearchSession excludes /me, supports C++/typo/escaping, caps groups, wraps cursor, and records picks', () => {
    const prefs = memoryPrefs();
    const session = createSearchSession({
      prefs,
      catalogOpts: {
        topics: sampleTopics,
        careers: sampleCareers,
        collectExtra: () => [
          { t: 'page', pg: 'me', ti: 'Private section', tx: 'Secret bookmark note', ic: 'i-lock', h: 'sand', meta: [] },
          { t: 'about', pg: 'about', ti: 'Languages', tx: 'German <script> & C++', ic: 'i-globe', h: 'purple', meta: [] },
        ],
      },
    });

    // Private page excluded from index and search
    assert.equal(session.query('secret', 'all').flat.length, 0);

    // Empty query shows pages + recents
    prefs.addRecentSearch('docker');
    const emptyView = session.query('', 'all');
    assert.equal(emptyView.groups[0].label, 'Jump to a page');
    assert.deepEqual(emptyView.recent, ['docker']);

    // C++ + HTML escaping in snippet/title + 1-typo tolerance + page filter
    const cppView = session.query('c++', 'all');
    assert.equal(cppView.groups.some(g => g.type === 'topic' && g.items[0].titleHtml.includes('Programming')), true);
    assert.equal(session.query('strasse', 'roadmap').flat.length, 1);
    assert.equal(session.query('fynance', 'all').flat[0].id, 'finance-buddy');
    const aboutView = session.query('c++', 'about');
    assert.equal(aboutView.groups[0].items[0].snippetHtml.includes('&lt;script&gt;'), true);

    // Topic group cap is 5 even with 6 matching topics; cursor wraps cleanly and pick saves query
    const capped = session.query('docker', 'all');
    const topicGroup = capped.groups.find(g => g.type === 'topic');
    assert.equal(topicGroup.items.length, 5);
    assert.equal(capped.activeIndex, 0);
    assert.equal(session.moveCursor(-1).activeIndex, capped.flat.length - 1);
    assert.equal(session.moveCursor(1).activeIndex, 0);
    const picked = session.pick(0);
    assert.ok(picked);
    assert.equal(prefs.getRecentSearches()[0], 'docker');
  });

  it('esc() neutralises every HTML metacharacter, including single quotes', () => {
    assert.equal(esc(`<a href="x" onclick='y'>&</a>`), '&lt;a href=&quot;x&quot; onclick=&#39;y&#39;&gt;&amp;&lt;/a&gt;');
  });

  it('ProjectDice enforces busy lock, avoids immediate repeat, and updates selected project on finishRoll', () => {
    const seq = [0.0, 0.25, 0.7, 0.0]; // first index avoids prev=-1; face=5
    let k = 0;
    const dice = createProjectDice(Catalog.PROJECTS, { rng: () => seq[k++ % seq.length] });
    const first = dice.startRoll();
    assert.ok(first);
    assert.equal(dice.getState().busy, true);
    assert.equal(dice.startRoll(), null, 'busy blocks overlapping rolls');
    const done = dice.finishRoll();
    assert.equal(dice.getState().busy, false);
    assert.equal(done.project.id, first.project.id);
    assert.equal(done.face >= 1 && done.face <= 6, true);

    const second = dice.startRoll();
    assert.notEqual(second.index, first.index);
    dice.cancel();
    assert.equal(dice.getState().busy, false);
    assert.equal(dice.getState().selected.id, first.project.id);
  });
});
