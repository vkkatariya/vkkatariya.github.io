import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loadInlineScript } from './_loader.mjs';

describe('Catalog, SearchEngine, and ProjectDice (Candidate 3)', () => {
  const { Catalog, SearchEngine, ProjectDice } = loadInlineScript('vk-core');

  const sampleTopics = [
    { id: 1, phase: 'foundation', badge: 'Essential', name: 'Programming Fundamentals', desc: 'C++ recommended', what: 'Syntax and pointers', why: ['Memory'], learn: [{ cat: 'Core', items: ['Pointers'] }], projects: [], resources: [] },
  ];
  const sampleCareers = [
    { title: 'ML Engineer', tagline: 'Models & pipelines', pct: 80, csReq: ['Linear Algebra'], additional: ['PyTorch'] },
  ];

  it('never indexes the private /me page even when passed in raw docs', () => {
    const docs = Catalog.buildDocs({
      topics: sampleTopics,
      careers: sampleCareers,
      collectExtra: () => [{ t: 'page', pg: 'me', ti: 'Private section', tx: 'Secret bookmark note', ic: 'i-lock', h: 'sand', meta: [] }],
    });
    assert.equal(docs.some((d) => d.pg === 'me'), false);
    assert.equal(SearchEngine.search(docs, 'secret', 'all').length, 0);
  });

  it('ranks title matches above text, handles C++ punctuation and German ß, and tolerates 1 typo', () => {
    const docs = Catalog.buildDocs({ topics: sampleTopics, careers: sampleCareers });
    const cpp = SearchEngine.search(docs, 'c++', 'all');
    assert.equal(cpp[0].d.ti, 'Programming Fundamentals');

    const typo = SearchEngine.search(docs, 'fynance', 'all');
    assert.equal(typo[0].d.ti, 'Finance Buddy');

    assert.equal(SearchEngine.norm('Straße'), 'strasse');
    assert.equal(SearchEngine.lev1('finance', 'fynance'), true);
    assert.equal(SearchEngine.lev1('finance', 'finances'), true);
    assert.equal(SearchEngine.lev1('finance', 'totally'), false);
  });

  it('highlights matched terms safely and filters by page', () => {
    const docs = Catalog.buildDocs({ topics: sampleTopics, careers: sampleCareers });
    const rx = SearchEngine.rxFor('c++');
    assert.equal(SearchEngine.mark('Learn C++ & <tags>', rx), 'Learn <mark>C++</mark> &amp; &lt;tags&gt;');
    assert.equal(SearchEngine.search(docs, 'pointers', 'about').length, 0);
    assert.ok(SearchEngine.search(docs, 'pointers', 'roadmap').length > 0);
  });

  it('esc() neutralises every HTML metacharacter, including single quotes', () => {
    const { esc } = loadInlineScript('vk-core');
    assert.equal(esc(`<a href="x" onclick='y'>&</a>`), '&lt;a href=&quot;x&quot; onclick=&#39;y&#39;&gt;&amp;&lt;/a&gt;');
  });

  it('ProjectDice avoids repeating prevIndex and picks from Catalog.PROJECTS', () => {
    assert.equal(Catalog.PROJECTS.length, 8);
    const seq = [0.0, 0.25];
    let k = 0;
    const first = ProjectDice.pickProject(Catalog.PROJECTS, () => seq[k++], 0);
    assert.equal(first.index, 2);
    assert.equal(first.project.id, Catalog.PROJECTS[2].id);
  });
});
