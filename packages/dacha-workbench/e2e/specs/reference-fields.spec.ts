import { test, expect } from '../fixtures';

test.beforeEach(async ({ editor }) => {
  await editor.explorer.expand('space-level');
  await editor.explorer.select('background_1');
  await editor.inspector.addComponent('Spawner');
});

test('a template field picks a root template and undoes the pick', async ({
  editor,
}) => {
  const panel = editor.inspector.panel('Spawner');
  const prefab = panel.getByRole('combobox').first();

  await editor.inspector.pick(prefab, 'player');
  await expect(panel.getByTitle('player', { exact: true })).toBeVisible();

  await editor.undo();
  await expect(panel.getByTitle('player', { exact: true })).toHaveCount(0);
});

test('a scene list undoes a reorder before undoing the last addition', async ({
  editor,
}) => {
  const panel = editor.inspector.panel('Spawner');
  const add = panel.getByRole('combobox').last();

  await editor.inspector.pick(add, 'menu');
  await editor.inspector.pick(add, 'island-level');

  const labels = panel.getByTitle(/^(menu|island-level)$/);
  await expect(labels).toHaveText(['menu', 'island-level']);

  const handles = panel.getByTestId('sortable-handle');
  await handles.first().dragTo(handles.last());
  await expect(labels).toHaveText(['island-level', 'menu']);
  await editor.undo();
  await expect(labels).toHaveText(['menu', 'island-level']);

  await editor.undo();
  await expect(labels).toHaveText(['menu']);
});
