import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(dir, '../..');
const assetsDir = path.join(root, 'assets');
const tmpOut = path.join(assetsDir, '.husky.tmp.js');
const htmlFile = path.join(root, 'index.html');

execFileSync('npx', ['esbuild', 'husky.js', '--bundle', '--minify', '--format=iife', `--outfile=${tmpOut}`], {
  cwd: dir,
  stdio: 'inherit',
});

const buf = readFileSync(tmpOut);
const hash = createHash('sha1').update(buf).digest('hex').slice(0, 8);
const filename = `husky.${hash}.min.js`;
const dest = path.join(assetsDir, filename);

for (const name of readdirSync(assetsDir)) {
  if (/^husky(\.[0-9a-f]{8})?\.min\.js$/.test(name) && name !== filename) {
    unlinkSync(path.join(assetsDir, name));
  }
}
writeFileSync(dest, buf);
unlinkSync(tmpOut);

const html = readFileSync(htmlFile, 'utf8');
const next = html.replace(/assets\/husky(?:\.[0-9a-f]{8})?\.min\.js(?:\?v=[0-9a-f]{8})?/g, `assets/${filename}`);
if (next !== html) writeFileSync(htmlFile, next);

console.log(`assets/${filename} built (${(buf.length / 1024).toFixed(1)} KB, sha1 ${hash})`);
