// @ts-check
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

// Ratchet for the glass/override stack: the numbers only go down. Every `!important` here beats an inline style, an SVG
// presentation attribute or a rule that cannot be reordered; anything the cascade can decide by itself should not have one.
const html = readFileSync('index.html', 'utf8');
const css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');

/** Remove every `@media (prefers-reduced-motion…) { … }` block (its `!important`s are the idiom for switching motion off). */
function withoutReducedMotion(text) {
  let out = '', i = 0;
  const re = /@media[^{]*prefers-reduced-motion[^{]*\{/g;
  for (let m; (m = re.exec(text));) {
    out += text.slice(i, m.index);
    let depth = 1, j = re.lastIndex;
    while (depth && j < text.length) depth += text[j] === '{' ? 1 : text[j] === '}' ? -1 : 0, j++;
    i = j; re.lastIndex = j;
  }
  return out + text.slice(i);
}

test.describe('css budget', () => {
  test('`!important` outside reduced-motion blocks stays at or below 44', () => {
    expect((withoutReducedMotion(css).match(/!important/g) || []).length).toBeLessThanOrEqual(44);
  });

  test('declarations that set a blur stay at or below 7, and the recipe is the one that reads --gl-blur', () => {
    const blurs = (css.match(/(?<![-\w])backdrop-filter\s*:\s*[^;}]*blur\(/g) || []).length;
    expect(blurs).toBeLessThanOrEqual(7);
    expect(css).toMatch(/backdrop-filter\s*:\s*blur\(var\(--gl-blur\)\)/);
  });

  test('no selector needs the html:root:root specificity patch', () => {
    expect(css.match(/html:root:root/g) || []).toEqual([]);
  });
});
