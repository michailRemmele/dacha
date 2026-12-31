import { test, expect } from '../fixtures';

test('a project behavior can be added to an actor and shows its options', async ({
  editor,
}) => {
  const { explorer, inspector } = editor;
  await explorer.expand('space-level');
  await explorer.select('background_1');

  const panel = await inspector.addComponent('Behaviors');
  await inspector.addScript(panel, 'Wobble');

  const preset = panel.getByTestId('wobble-preset');
  const count = (await editor.readProject()).scenes.length;
  await expect(preset).toHaveText(String(count));
  const input = panel.getByRole('spinbutton', { name: 'Amplitude' });
  await expect(input).toHaveValue('3');
  await preset.click();
  await expect(input).toHaveValue(String(count + 10));
  await editor.undo();
  await expect(input).toHaveValue('3');
  await editor.redo();
  await expect(input).toHaveValue(String(count + 10));
  await editor.save();
  await expect
    .poll(async () => JSON.stringify(await editor.readProject()))
    .toContain('"amplitude":' + String(count + 10));
});

test('a project shader can be chosen on a mesh and shows its options', async ({
  editor,
}) => {
  const { explorer, inspector } = editor;
  await explorer.expand('space-level');
  await explorer.select('background_1');

  const panel = await inspector.addComponent('Mesh');
  await panel.getByTitle('Material', { exact: true }).click();
  await inspector.choose(panel.getByRole('combobox').last(), 'Ripple');

  await expect(panel.getByText('Frequency', { exact: true })).toBeVisible();
});

test('renderer filter effects keep their own options panels after reordering', async ({
  editor,
}) => {
  const { inspector } = editor;
  await inspector.openTab('Systems');
  await inspector.header('Renderer').click();

  const panel = inspector.panel('Renderer');
  await expect(panel.getByText('Filter Effects')).toBeVisible();
  await inspector.addScript(panel, 'Tint');

  await expect(panel.getByText('Color', { exact: true })).toBeVisible();

  // Two instances of the same script keep their own expanded sections.
  await panel.getByText('Tint', { exact: true }).click();
  await inspector.addScript(panel, 'Tint');
  const colors = panel.getByText('Color', { exact: true });
  await expect(colors.first()).toBeHidden();
  await expect(colors.last()).toBeVisible();

  const handles = panel.getByTestId('sortable-handle');
  await handles.first().dragTo(handles.last());
  await expect(colors.first()).toBeVisible();
  await expect(colors.last()).toBeHidden();
  await editor.undo();
  await expect(colors.first()).toBeHidden();
  await expect(colors.last()).toBeVisible();
});
