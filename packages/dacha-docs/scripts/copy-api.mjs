import { cp, rm, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { requiredApiFiles } from './api-pages.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const source = path.resolve(here, '../../dacha/docs');
const target = path.resolve(here, '../public/api');

for (const file of requiredApiFiles) {
  try {
    await access(path.join(source, file));
  } catch {
    console.error(
      `Missing ${file} in ${source}. Run "npm run docs:api" first.`,
    );
    process.exit(1);
  }
}

await rm(target, { recursive: true, force: true });
await cp(source, target, { recursive: true });

console.warn(`Copied typedoc output into ${target}`);
