import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const htmlPath = new URL('../../index.html', import.meta.url);

export function loadInlineScript(id) {
  const html = readFileSync(htmlPath, 'utf8');
  const m = html.match(new RegExp(`<script id="${id}">([\\s\\S]*?)<\\/script>`));
  assert.ok(m, `Missing <script id="${id}"> in index.html`);
  const mod = { exports: {} };
  const fn = new Function('module', 'exports', m[1]);
  fn(mod, mod.exports);
  return mod.exports;
}
