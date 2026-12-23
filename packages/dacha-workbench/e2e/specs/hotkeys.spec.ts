import { test, expect } from '../fixtures';

test.beforeEach(async ({ editor }) => {
  await editor.explorer.expand('space-level');
});

test('the Edit menu Copy and Paste commands duplicate an actor', async ({
  editor,
}) => {
  const { explorer } = editor;
  await explorer.addActor('space-level');

  await expect(explorer.selectedNodes()).toHaveText('Actor');
  await editor.clickMenuItem('Edit', 'Copy');
  await explorer.select('space-level');
  await explorer.collapse('space-level');
  await expect(explorer.nodes('Actor')).toHaveCount(0);
  await editor.clickMenuItem('Edit', 'Paste');
  await expect(explorer.selectedNodes()).toHaveText('space-level');

  await expect(explorer.nodes('Actor')).toHaveCount(1);
  await expect(explorer.nodes('Actor 2')).toHaveCount(1);
});

test('Paste and Undo in a focused name field use native text history', async ({
  editor,
}) => {
  await editor.explorer.select('background_1');
  await editor.writeClipboard('pasted_name');

  const nameInput = editor.window.getByRole('textbox', { name: 'Name' });
  await nameInput.selectText();
  await editor.clickMenuItem('Edit', 'Paste');

  await expect(nameInput).toHaveValue('pasted_name');
  await editor.clickMenuItem('Edit', 'Undo');
  await expect(nameInput).toHaveValue('background_1');
  await nameInput.blur();
  await expect(editor.explorer.nodes('background_1')).toHaveCount(1);
});
