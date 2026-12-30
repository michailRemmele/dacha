import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium, expect, test } from '@playwright/test';
import type { GameDefinition } from 'dacha';

import { Explorer } from '../pages/explorer';
import { Inspector } from '../pages/inspector';

test('the installed CLI loads, saves and reloads a custom widget', async () => {
  const game = process.env.DACHA_INSTALLED_GAME!;
  const widget = path.join(game, 'src/movement.widget.tsx');
  const file = path.join(game, 'data/data.json');
  const readGame = (): GameDefinition => JSON.parse(readFileSync(file, 'utf8'));

  const browser = await chromium.connectOverCDP(
    process.env.WORKBENCH_ENDPOINT!,
  );
  const context = browser.contexts()[0];
  const page = context.pages()[0] ?? (await context.waitForEvent('page'));
  const explorer = new Explorer(page);
  const inspector = new Inspector(page);

  await explorer.selectBranch(['level', 'player']);
  const panel = await inspector.expand('Movement');
  const form = panel.getByTestId('movement-widget');
  await expect(form).toHaveAttribute('data-modules', /^[1-9]\d*$/);
  await expect(form.getByText('Custom speed')).toBeVisible();

  const expected = readGame();
  const player = expected.scenes[0].actors.find(
    (actor) => actor.name === 'player',
  );
  const movement = player?.components?.find(
    (component) => component.name === 'Movement',
  );
  if (!movement) {
    throw new Error('Missing Movement component on the starter player');
  }
  expect(movement.config.speed).toBe(120);
  movement.config.speed = 175;

  // The first save also fills the starter textures' missing schema defaults.
  for (const asset of expected.assets) {
    if (asset.kind === 'texture') {
      asset.data.filter ??= 'nearest';
      asset.data.wrap ??= 'clamp';
    }
  }

  const input = form.getByRole('spinbutton');
  await expect(input).toHaveValue('120');
  await input.fill('175');
  await input.press('Enter');
  await expect(form.locator('output')).toHaveText('175');
  await page.evaluate(() => window.electron.triggerSave());
  await expect.poll(readGame).toEqual(expected);

  // On reload let TypeScript import react/jsx-runtime for this file only.
  const source = readFileSync(widget, 'utf8');
  const updated = source.replace('Custom speed', 'Reloaded speed');
  writeFileSync(widget, `/** @jsxRuntime automatic */\n${updated}`);
  await expect(form.getByText('Reloaded speed')).toBeVisible();
  await expect(form).toHaveCount(1);
  await expect(input).toHaveValue('175');
  await browser.close();
});
