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

  test('no rule is a no-op: an unmarked rule cannot beat the inline style it selects, and a reduced-motion repeat of the global reset adds nothing', () => {
    // [style*="color: …"] selects an element by an inline property; a rule that sets that same property without !important loses to it
    const shadowed = [...css.matchAll(/(?:^|[}{;])\s*([^{}@;]*\[style\*="\s*([a-z-]+)\s*:?[^{}]*)\{([^}]*)\}/g)]
      .filter(m => new RegExp(`(?<![-\\w])${m[2]}\\s*:`).test(m[3]) && !new RegExp(`(?<![-\\w])${m[2]}\\s*:[^;}]*!important`).test(m[3]))
      .map(m => m[1].trim().slice(0, 70));
    expect(shadowed, 'rules that set the property an inline style already sets, without !important').toEqual([]);
    const barFill = css.match(/#pg-projects \.bar-fill\s*\{[^}]*\}/)?.[0] ?? '';
    expect(barFill, 'the finance bars get their colour from the inline background the renderer writes').not.toMatch(/background\s*:/);
    const rm = [...css.matchAll(/@media[^{]*prefers-reduced-motion:\s*reduce[^{]*\{/g)].length;
    const repeat = css.match(/prefers-reduced-motion:\s*reduce\)\s*\{\s*\.widget[^}]*\{\s*transition-duration:\s*\.001ms\s*!important;\s*\}\s*\}/);
    expect(rm).toBeGreaterThan(0);
    expect(repeat, 'a .widget-only reduced-motion repeat that the global reset already covers').toBeNull();
  });

  test('a comment that names an !important is followed by one', () => {
    const withComments = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n');
    const stale = [...withComments.matchAll(/\/\*((?:(?!\*\/)[\s\S])*?!important(?:(?!\*\/)[\s\S])*?)\*\/([\s\S]{0,700})/g)]
      .filter(m => !/!important/.test(m[2].replace(/\/\*[\s\S]*?\*\//g, '')))
      .map(m => m[1].trim().slice(0, 80));
    expect(stale).toEqual([]);
  });
});
