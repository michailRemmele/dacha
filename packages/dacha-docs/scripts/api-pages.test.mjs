import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  checkEnginePages,
  readPages,
} from '../../../scripts/typedoc-pages.mjs';
import { checkSearch, validateLinks } from './api-pages.mjs';

const makeSite = (t, files) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'dacha-site-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const [name, html] of Object.entries(files)) {
    const file = path.join(dir, name);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, html);
  }
  return dir;
};

test('checks local links in both directions and within the API', (t) => {
  const dir = makeSite(t, {
    'guide/index.html': `<a href="/api/">API</a>
      <a href="../api/classes/World.html?tab=api#load%20scene">Load</a>
      <h2 id="start">Start</h2>`,
    'api/index.html': '<a href="classes/World.html">World</a>',
    'api/classes/World.html': `<h2 id="load scene">Load</h2>
      <a href="#load%20scene">Here</a>
      <a href="https://dachajs.org/guide/#start">Guide</a>
      <a href="https://example.com/api/missing">External</a>`,
  });

  assert.deepEqual(validateLinks(readPages(dir)), { checked: 5, broken: [] });
});

test('reports the source and target of missing files and anchors', (t) => {
  const dir = makeSite(t, {
    'api/index.html': `<a href="missing.html">Missing</a>
      <a href="/guide/#missing">Guide</a>`,
    'guide/index.html': '<a href="/api/#missing">API</a>',
  });

  assert.deepEqual(validateLinks(readPages(dir)).broken.sort(), [
    'api/index.html -> /guide/#missing',
    'api/index.html -> missing.html',
    'guide/index.html -> /api/#missing',
  ]);
});

test('rejects a merge that removes an engine anchor even if nothing links to it', (t) => {
  const before = makeSite(t, {
    'index.html': '<h2 id="sections">Sections</h2>',
  });
  const after = makeSite(t, { 'index.html': '<h2>Sections</h2>' });

  assert.throws(() => checkEnginePages(before, after), /index\.html#sections/);
});

test('checks search-only targets and distinguishes the two Field results', (t) => {
  const dir = makeSite(t, {
    'api/types/Field.html': '',
    'api/functions/dacha-workbench.Field.html': '',
  });
  const pages = readPages(dir);
  const engine = {
    name: 'Field',
    url: 'types/Field.html',
    classes: 'dacha-engine',
  };
  const editor = {
    name: 'Field',
    url: 'functions/dacha-workbench.Field.html',
    parent: 'dacha-workbench',
  };
  const missing = { name: 'Actor', url: 'classes/Actor.html' };

  assert.deepEqual(checkSearch(pages, [engine, editor]), []);
  assert.deepEqual(checkSearch(pages, [engine, editor, missing]), [
    'api/assets/search.js (Actor) -> classes/Actor.html',
  ]);
  assert.deepEqual(checkSearch(pages, [{ ...engine, classes: '' }]), [
    'api/assets/search.js -> expected dacha.Field',
    'api/assets/search.js -> expected dacha-workbench.Field',
  ]);
});
