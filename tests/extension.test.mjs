// The Chrome extension (extension/) reuses the site's translator: its manifest must point at real
// files, and every site module the popup imports must exist (scripts/build_extension.py copies them).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const ext = join(root, 'extension');
const manifest = JSON.parse(readFileSync(join(ext, 'manifest.json'), 'utf8'));
const importsOf = (file) => [...readFileSync(file, 'utf8').matchAll(/^\s*import\s+(?:[^'"]*?\s+from\s+)?['"](\.[^'"]+)['"]/gm)].map((m) => m[1]);

test('manifest is MV3 with a valid version', () => {
  assert.equal(manifest.manifest_version, 3);
  assert.match(manifest.version, /^\d+(\.\d+){0,3}$/);
  assert.ok(manifest.name.length <= 75, 'Chrome Web Store limit: name ≤ 75 characters');
  assert.ok(manifest.description.length <= 132, 'Chrome Web Store limit: description ≤ 132 characters');
});

test('every file the manifest names exists', () => {
  const files = [
    ...Object.values(manifest.icons),
    ...Object.values(manifest.action.default_icon),
    manifest.action.default_popup,
    manifest.background.service_worker,
  ];
  for (const f of files) assert.ok(existsSync(join(ext, f)), `extension/${f} missing`);
  assert.ok(manifest.icons['128'], 'the Chrome Web Store needs a 128px icon');
});

test('the popup only imports site modules that exist, and their imports exist too', () => {
  const seen = new Set();
  const todo = importsOf(join(ext, 'popup.js')).map((s) => join(root, s)); // popup.js sits in the bundle root
  while (todo.length) {
    const f = todo.pop();
    if (seen.has(f)) continue;
    seen.add(f);
    assert.ok(existsSync(f), `${relative(root, f)} is imported by the popup but does not exist`);
    assert.ok(relative(root, f).replace(/\\/g, '/').startsWith('js/'), `${relative(root, f)} is outside js/`);
    for (const s of importsOf(f)) todo.push(join(dirname(f), s));
  }
  assert.ok([...seen].some((f) => f.endsWith(join('translator', 'panel.js'))));
});

test('the popup loads its scripts as files (MV3 forbids inline scripts)', () => {
  const html = readFileSync(join(ext, 'popup.html'), 'utf8');
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    assert.match(m[1], /\bsrc=/, 'inline <script> in popup.html');
    assert.equal(m[2].trim(), '');
  }
  for (const m of html.matchAll(/(?:src|href)="([^":]+)"/g)) {
    const inExt = existsSync(join(ext, m[1]));
    const fromSite = existsSync(join(root, m[1]));
    assert.ok(inExt || fromSite, `popup.html references ${m[1]}, which is neither in extension/ nor the site`);
  }
});
