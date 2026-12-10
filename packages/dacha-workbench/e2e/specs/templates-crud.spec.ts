import { test, expect } from '../fixtures';

test.beforeEach(async ({ editor }) => {
  await editor.explorer.openTab('Templates');
});

test('deleting a template removes it from the tree', async ({ editor }) => {
  const { explorer } = editor;

  await explorer.addTemplate();
  await expect(explorer.nodes('Template')).toHaveCount(1);

  await explorer.select('Template');
  await explorer.delete();

  await expect(explorer.nodes('Template')).toHaveCount(0);
});

test('moving a template child keeps scene instances working', async ({
  editor,
}) => {
  const { explorer } = editor;
  const errors = editor.collectErrors();
  // The scene view rebuilds the shown scene, so show the one with player_1, an
  // instance of the player template.
  await explorer.openTab('Scenes');
  await explorer.open('space-level');
  await explorer.openTab('Templates');

  await explorer.nodes('player').click({ button: 'right' });
  await editor.window.getByRole('menuitem', { name: 'Add child' }).click();
  await explorer.open('player');
  await explorer.select('playerHitBox');
  await explorer.cut();
  await explorer.select('Template');
  await explorer.paste();
  await explorer.expand('Template');
  await expect(explorer.nodes('playerHitBox')).toHaveCount(1);

  await explorer.openTab('Scenes');
  await explorer.select('player_1');
  await expect(
    editor.window.getByRole('textbox', { name: 'Template' }),
  ).toHaveValue('player');
  expect(errors).toEqual([]);
});
