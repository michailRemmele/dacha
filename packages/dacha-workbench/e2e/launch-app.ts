import { cpSync, mkdtempSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { _electron as electron } from '@playwright/test';
import type { GameDefinition } from 'dacha';
import type { ElectronApplication, Page } from '@playwright/test';

const WORKBENCH_ROOT = path.resolve(__dirname, '..');
const MAIN_ENTRY = path.join(WORKBENCH_ROOT, 'index.js');
const SOURCE_FIXTURE = path.join(WORKBENCH_ROOT, 'fixture');

export const E2E_WINDOW_WIDTH = 1200;
export const E2E_WINDOW_HEIGHT = 800;

export interface LaunchedApp {
  app: ElectronApplication;
  window: Page;
}

export const launchApp = async (
  game?: GameDefinition,
  extension?: string,
): Promise<LaunchedApp> => {
  // realpath: on macOS the temp dir is a symlink (/var → /private/var), and webpack
  // resolves the extension entry to the real path, missing the virtual module.
  const originalCwd = realpathSync(
    mkdtempSync(path.join(tmpdir(), 'dacha-workbench-e2e-')),
  );

  const fixtureCopy = path.join(originalCwd, 'fixture');
  cpSync(SOURCE_FIXTURE, fixtureCopy, { recursive: true });

  if (extension) {
    cpSync(extension, path.join(fixtureCopy, 'src'), { recursive: true });
  }

  if (game) {
    writeFileSync(path.join(fixtureCopy, 'config.json'), JSON.stringify(game));
  }

  // A real project has a tsconfig.json at its root, where the editor puts the
  // extension entry. Without one, ts-loader walks up to an unrelated config.
  writeFileSync(
    path.join(originalCwd, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        target: 'es2021',
        jsx: 'react',
        module: 'esnext',
        moduleResolution: 'bundler',
        strict: true,
        skipLibCheck: true,
        isolatedModules: true,
      },
    }),
  );

  const workbenchConfigPath = path.join(originalCwd, 'editor-config.json');
  writeFileSync(
    workbenchConfigPath,
    JSON.stringify({
      gameFile: path.join(fixtureCopy, 'config.json'),
      assetsRoot: fixtureCopy,
      contextRoot: path.join(fixtureCopy, 'src'),
      autoSave: false,
    }),
  );

  // If this test runner itself is spawned from inside another Electron app
  // (e.g. an Electron-based IDE/extension host), ELECTRON_RUN_AS_NODE=1 gets
  // inherited via process.env and forces the launched Electron binary into
  // plain-Node mode, making `require('electron')` return a path string
  // instead of the real API. Strip it so the app always launches for real.
  const env = {
    ...process.env,
    NODE_ENV: 'production',
    EDITOR_CONFIG: workbenchConfigPath,
    ORIGINAL_CWD: originalCwd,
    DACHA_E2E: '1',
  } as Record<string, string>;
  delete env.ELECTRON_RUN_AS_NODE;

  const app = await electron.launch({
    args: [MAIN_ENTRY],
    cwd: WORKBENCH_ROOT,
    env,
  });

  const window = await app.firstWindow();

  await app.evaluate(
    ({ BrowserWindow }, size) => {
      const [win] = BrowserWindow.getAllWindows();
      win.setContentSize(size.width, size.height);
    },
    { width: E2E_WINDOW_WIDTH, height: E2E_WINDOW_HEIGHT },
  );

  await window.waitForFunction(
    (size) =>
      globalThis.innerWidth === size.width &&
      globalThis.innerHeight === size.height,
    { width: E2E_WINDOW_WIDTH, height: E2E_WINDOW_HEIGHT },
  );

  return { app, window };
};

export const closeApp = async (launched: LaunchedApp): Promise<void> => {
  await launched.window.evaluate(() =>
    window.electron.setUnsavedChanges(false),
  );
  await launched.app.close();
};
