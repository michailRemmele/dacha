import type { Config } from 'dacha';
import { test as base } from '@playwright/test';

import { launchApp, closeApp } from './launch-app';
import { Editor } from './pages/editor';

/** Every test gets its own editor, launched over a fresh copy of the fixture project. */
export const test = base.extend<{ editor: Editor; projectConfig?: Config }>({
  projectConfig: [undefined, { option: true }],
  editor: async ({ projectConfig }, use) => {
    const launched = await launchApp(projectConfig);
    await use(new Editor(launched));
    await closeApp(launched);
  },
});

export { expect } from '@playwright/test';
