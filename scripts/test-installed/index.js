const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { parseArgs } = require('node:util');

const { values, positionals: archives } = parseArgs({
  options: { 'no-editor': { type: 'boolean' } },
  allowPositionals: true,
});
const withEditor = !values['no-editor'];

const root = path.resolve(__dirname, '../..');
const suite = path.join(root, 'packages/dacha-workbench/e2e/installed');
const game = fs.realpathSync(
  fs.mkdtempSync(path.join(os.tmpdir(), 'dacha-game-')),
);
const env = {
  ...process.env,
  DACHA_INSTALLED_GAME: game,
  DACHA_E2E_HIDDEN: '1',
};
delete env.NODE_PATH;
delete env.NODE_OPTIONS;
delete env.NODE_ENV;
delete env.ELECTRON_RUN_AS_NODE;

if (withEditor) {
  delete env.DACHA_SKIP_APP_BUILD;
  delete env.ELECTRON_SKIP_BINARY_DOWNLOAD;
} else {
  env.DACHA_SKIP_APP_BUILD = '1';
  env.ELECTRON_SKIP_BINARY_DOWNLOAD = '1';
}

const run = (cwd, ...args) => {
  execFileSync(process.execPath, args, { cwd, env, stdio: 'inherit' });
};

const npm = (...args) => run(game, process.env.npm_execpath, ...args);

console.warn('Testing the installed packages in', game);
for (let dir = game; ; dir = path.dirname(dir)) {
  assert(
    !fs.existsSync(path.join(dir, 'node_modules')),
    `Shared dependencies in ${dir}`,
  );
  if (dir === path.dirname(dir)) {
    break;
  }
}

run(root, 'packages/create-dacha/bin/index.js', game);

if (archives.length) {
  assert.equal(archives.length, 2, 'Pass both local archives');
  npm('install', ...archives.map((archive) => path.resolve(archive)));
} else {
  run(root, process.env.npm_execpath, 'run', 'pack:local', '--', '--to', game);
}

npm('ls', 'dacha', 'dacha-workbench', 'typescript', 'pixi.js', '@types/react');

const modules = path.join(game, 'node_modules');
for (const name of ['dacha', 'dacha-workbench', 'typescript']) {
  const directory = path.join(modules, name);
  assert.equal(fs.realpathSync(directory), directory);
}

const widget = 'movement.widget.tsx';
fs.copyFileSync(path.join(suite, widget), path.join(game, 'src', widget));
npm('run', 'typecheck');
npm('run', 'typecheck', '--', '--strict', '--skipLibCheck', 'false');
npm('run', 'build');

if (withEditor) {
  const config = path.join(suite, 'playwright.config.ts');
  fs.copyFileSync(
    path.join(__dirname, 'workbench.cjs'),
    path.join(game, 'workbench.cjs'),
  );
  run(
    root,
    require.resolve('@playwright/test/cli'),
    'test',
    '--config',
    config,
  );
}

fs.rmSync(game, { recursive: true, force: true });
