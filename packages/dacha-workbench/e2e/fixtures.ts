import type { GameDefinition } from 'dacha';
import { test as base } from '@playwright/test';

import { launchApp, closeApp } from './launch-app';
import { Editor } from './pages/editor';

/** Every test gets its own editor, launched over a fresh copy of the fixture project. */
export const test = base.extend<{
  editor: Editor;
  game?: GameDefinition;
  extension?: string;
}>({
  game: [undefined, { option: true }],
  extension: [undefined, { option: true }],
  editor: async ({ game, extension }, use) => {
    const launched = await launchApp(game, extension);
    await use(new Editor(launched));
    await closeApp(launched);
  },
});

export { expect } from '@playwright/test';
