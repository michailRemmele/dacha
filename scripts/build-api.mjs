import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { checkEnginePages } from './typedoc-pages.mjs';

const typedoc = fileURLToPath(
  new URL('bin/typedoc', import.meta.resolve('typedoc/package.json')),
);

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));

const runTypeDoc = (options, ...args) => {
  execFileSync(process.execPath, [typedoc, '--options', options, ...args], {
    stdio: 'inherit',
  });
};

const extract = (directory, name, ...args) => {
  const options = `packages/${name}/typedoc.json`;
  const file = path.join(directory, `${name}.json`);
  console.log(`Checking the ${name} API`);
  runTypeDoc(options, '--json', file, ...args);

  const model = readJson(file);
  if (
    model.name !== name ||
    model.packageName !== name ||
    !model.children?.length
  ) {
    throw new Error(`Invalid TypeDoc project for ${name}`);
  }
  return { file, model, config: readJson(options) };
};

const buildApi = (directory) => {
  // Merge skips notExported, so validate both projects in separate processes first.
  const baseline = path.join(directory, 'engine');
  const engine = extract(directory, 'dacha', '--out', baseline);
  const workbench = extract(directory, 'dacha-workbench');

  // Keep the existing engine URLs. The standalone project has no parent
  // to merge into, so add this tag only to its temporary JSON copy.
  engine.model.comment ??= { summary: [] };
  engine.model.comment.blockTags ??= [];
  engine.model.comment.blockTags.push({
    tag: '@mergeModuleWith',
    content: [{ kind: 'text', text: '<project>' }],
  });
  writeFileSync(engine.file, JSON.stringify(engine.model));

  const output = path.resolve('packages/dacha/docs');
  const options = path.join(directory, 'merge.json');
  const config = {
    extends: path.resolve('scripts/typedoc-site.json'),
    entryPointStrategy: 'merge',
    entryPoints: [engine.file, workbench.file],
    out: output,
    packagesRequiringDocumentation: [
      engine.model.name,
      ...workbench.config.packagesRequiringDocumentation,
    ],
    categoryOrder: [
      ...engine.config.categoryOrder.filter((category) => category !== '*'),
      'Workbench',
      ...workbench.config.categoryOrder,
      '*',
    ],
  };
  writeFileSync(options, JSON.stringify(config));
  runTypeDoc(options);
  checkEnginePages(baseline, output);
};

const directory = mkdtempSync(path.join(tmpdir(), 'dacha-api-'));

try {
  buildApi(directory);
} catch (error) {
  if (!error.status) {
    throw error;
  }
  process.exitCode = error.status;
} finally {
  rmSync(directory, { recursive: true, force: true });
}
