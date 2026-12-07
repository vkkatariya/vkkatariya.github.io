// @ts-check
import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import { execSync } from 'node:child_process';

// Guards against dead weight: files nobody references and CSS rules that can no longer match anything. A class built at
// run time ('modal-' + name) never appears whole in the markup or the JS, so such names are listed here with the code
// that builds them.
const BUILT_AT_RUN_TIME = [
  // `badge-${t.badgeType}` in the roadmap topic card and modal renderers; badgeType is one of these six in the topic data
  'badge-advanced', 'badge-core', 'badge-critical', 'badge-essential', 'badge-professional', 'badge-system',
];

const html = readFileSync('index.html', 'utf8');
const css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g, ''); // comments mention class names too
const outsideCss = html.replace(/<style[^>]*>[\s\S]*?<\/style>/g, '');

test.describe('dead surface', () => {
  test('every tracked file directly in assets/ is referenced by the app, the resume pages, the manifest or the Vercel config', () => {
    const readers = ['index.html', ...readdirSync('prototypes/resume').filter(f => f.endsWith('.html')).map(f => `prototypes/resume/${f}`), 'assets/site.webmanifest', 'vercel.json', '.vercelignore'];
    const text = readers.map(f => readFileSync(f, 'utf8')).join('\n');
    const tracked = execSync('git ls-files assets', { encoding: 'utf8' }).split('\n').filter(Boolean)
      .filter(f => !f.slice('assets/'.length).includes('/')).map(f => f.slice('assets/'.length));
    expect(tracked.length).toBeGreaterThan(5);
    expect(tracked.filter(name => !text.includes(name)), 'unreferenced files in assets/').toEqual([]);
  });

  test('every class and id a CSS selector names appears in the markup or the JS', () => {
    // selectors only: the text before each "{", minus at-rule preludes and attribute selectors (their quoted values hold dots)
    const selectors = [...css.matchAll(/(?:^|[}{;])\s*([^{}@;]+)\{/g)].map(m => m[1]).filter(sel => !/^\s*(from|to|[\d.]+%)(\s*,\s*(from|to|[\d.]+%))*\s*$/.test(sel));
    const tokens = new Set();
    // names inside :is()/:where()/:has()/:not() are optional alternatives, so a dead one does not make the rule dead
    const optional = /:(?:not|is|where|has)\((?:[^()]|\([^()]*\))*\)/g;
    for (const sel of selectors) for (const m of sel.replace(/\[[^\]]*\]/g, '').replace(optional, '').matchAll(/[.#]([A-Za-z_][\w-]*)/g)) tokens.add(m[1]);
    expect(tokens.size).toBeGreaterThan(300); // sanity: the extraction found the stylesheet
    const dead = [...tokens].filter(t => !BUILT_AT_RUN_TIME.includes(t) && !new RegExp(`(?<![\\w-])${t.replace(/[-\\^$*+?.()|[\]{}]/g, '\\$&')}(?![\\w-])`).test(outsideCss));
    expect(dead.sort(), 'CSS names that match nothing in the markup or the JS').toEqual([]);
  });
});
