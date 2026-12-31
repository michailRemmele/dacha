import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import { readPages } from '../../../scripts/typedoc-pages.mjs';
import { checkSearch, requiredApiFiles, validateLinks } from './api-pages.mjs';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const pages = readPages(dist);

// TypeDoc embeds compressed JSON in a script. Read the data without running it.
const search = readFileSync(path.join(dist, 'api/assets/search.js'), 'utf8');
const encoded = search.match(
  /^window\.searchData = "([A-Za-z0-9+/=]+)";\s*$/,
)?.[1];
if (!encoded) {
  throw new Error('Unrecognized TypeDoc search data in api/assets/search.js');
}
const { rows } = JSON.parse(inflateSync(Buffer.from(encoded, 'base64')));
const { checked, broken } = validateLinks(pages);
broken.push(...checkSearch(pages, rows));

for (const file of requiredApiFiles) {
  if (file.endsWith('.html') && !pages.has('api/' + file)) {
    broken.push(`Missing API page: /api/${file}`);
  }
}

if (broken.length) {
  console.error(broken.join('\n'));
  process.exitCode = 1;
} else {
  console.log(
    `Checked ${checked} API links and ${rows.length} search results.`,
  );
}
