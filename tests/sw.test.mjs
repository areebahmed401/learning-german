// The offline cache (sw.js) must list every js/css file, or the home-screen app breaks offline.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const sw = readFileSync(new URL('sw.js', root), 'utf8');
const shell = JSON.parse(sw.match(/const SHELL = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"').replace(/,\s*\]/, ']'));

const rootPath = fileURLToPath(root);
const files = (dir, ext) => readdirSync(join(rootPath, dir), { recursive: true })
  .filter((f) => f.endsWith(ext))
  .map((f) => relative(rootPath, join(rootPath, dir, f)).replace(/\\/g, '/'));

test('every js and css file is in the offline shell', () => {
  for (const f of [...files('js', '.js'), ...files('css', '.css')]) assert.ok(shell.includes(f), `${f} missing from SHELL in sw.js`);
});

test('every shell file exists', () => {
  for (const f of shell) if (f !== './') assert.ok(existsSync(new URL(f, root)), `${f} in SHELL does not exist`);
});

test('the deploy bundles the home-screen files', () => {
  const yml = readFileSync(new URL('.github/workflows/pages.yml', root), 'utf8');
  for (const f of ['manifest.webmanifest', 'sw.js', 'icons']) assert.match(yml, new RegExp(`cp -r .*${f.replace('.', '\.')}`));
});
