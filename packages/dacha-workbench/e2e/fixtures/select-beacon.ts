import { expect } from '@playwright/test';

import type { Editor } from '../pages/editor';

export async function selectBeacon({
  explorer,
  canvas,
}: Editor): Promise<void> {
  await explorer.open('Village');
  await canvas.selectTool('pointer');
  await canvas.click();
  await expect(explorer.selectedNodes()).toHaveText('Beacon');
}
