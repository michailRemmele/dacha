import { test, expect } from '../fixtures';

test.beforeEach(async ({ editor }) => {
  await editor.explorer.expand('space-level');
});

test('a new Health component shows its defaults and reveals Regeneration when enabled', async ({
  editor,
}) => {
  await editor.explorer.select('background_1');

  const panel = await editor.inspector.addComponent('Health');
  const regenerates = panel.getByRole('checkbox', { name: 'Regenerates' });
  const section = panel.getByText('Regeneration', { exact: true });

  await expect(panel.getByRole('spinbutton', { name: /^Points/ })).toHaveValue(
    '100',
  );
  await expect(regenerates).not.toBeChecked();
  await expect(section).toBeHidden();

  await regenerates.check();
  await expect(section).toBeVisible();

  await section.click();
  await expect(
    panel.getByRole('spinbutton', { name: /^Regeneration Rate/ }),
  ).toHaveValue('5');

  await regenerates.uncheck();
  await expect(section).toBeHidden();
});

test('an added component opens and stays open for its type across actors', async ({
  editor,
}) => {
  const { explorer, inspector } = editor;
  const spriteTexture = inspector
    .panel('Sprite')
    .getByRole('button', { name: 'Texture' });
  const transformField = inspector
    .panel('Transform')
    .getByRole('spinbutton')
    .first();

  await explorer.addActor('space-level');
  await explorer.select('Actor');
  await inspector.addComponent('Sprite');

  await expect(spriteTexture).toBeVisible();
  await expect(transformField).toBeHidden();

  await explorer.select('player_1');

  await expect(inspector.header('Keyboard Control')).toBeVisible();
  await expect(
    editor.window.getByRole('button', { name: 'Add New Bind' }),
  ).toBeHidden();

  await explorer.select('Actor');

  await expect(spriteTexture).toBeVisible();
  await expect(transformField).toBeHidden();
});

test('removing a local component reveals one added to the template later', async ({
  editor,
}) => {
  const { explorer, inspector } = editor;
  await explorer.select('background_1');
  const panel = await inspector.addComponent('Health');
  const points = panel.getByRole('spinbutton', { name: /^Points/ });
  const badge = panel.getByRole('img', { name: 'Added component' });

  await explorer.openTab('Templates');
  await explorer.select('background');
  await inspector.addComponent('Health');
  await points.fill('120');
  await points.blur();

  await explorer.openTab('Scenes');
  await explorer.select('background_1');
  await expect(points).toHaveValue('100');
  await expect(badge).toBeVisible();
  await inspector.removeButton('Health').press('Enter');
  await expect(points).toHaveValue('120');
  await expect(badge).toHaveCount(0);
  await expect(inspector.restoreButton('Health')).toHaveCount(0);
  await editor.undo();
  await expect(points).toHaveValue('100');
  await expect(badge).toBeVisible();
});

test('screenshot: schema mismatch', async ({ editor }) => {
  const { explorer, inspector } = editor;
  await explorer.expand('component-schema-test');
  await explorer.select('schema_test_actor');

  await expect(inspector.header('Transform')).toBeVisible();
  await expect(inspector.header('Legacy Component')).toBeVisible();

  await expect(inspector.root).toHaveScreenshot('schema-mismatch.png');
});
