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

test('Undo follows text editing and returns to the project without moving focus', async ({
  editor,
}) => {
  const { window, explorer, inspector } = editor;
  await explorer.addActor('space-level');
  await explorer.select('background_1');
  await editor.writeClipboard('pasted_name');

  const nameInput = editor.window.getByRole('textbox', { name: 'Name' });
  await nameInput.selectText();
  await editor.clickMenuItem('Edit', 'Paste');

  await expect(nameInput).toHaveValue('pasted_name');
  await editor.clickMenuItem('Edit', 'Undo');
  await expect(nameInput).toHaveValue('background_1');
  await editor.pressHistoryShortcut('redo');
  await expect(nameInput).toHaveValue('pasted_name');

  if (process.platform !== 'darwin') {
    await window.getByRole('button', { name: 'Edit', exact: true }).click();
    await window.getByRole('menuitem', { name: 'Undo' }).click();
    await expect(nameInput).toBeFocused();
  } else {
    await nameInput.press('Meta+z');
  }

  await expect(nameInput).toHaveValue('background_1');
  await editor.clickMenuItem('Edit', 'Undo');

  const search = inspector.root.getByRole('combobox').last();
  await search.click();
  await search.press('c');
  await expect(search).toHaveValue('c');
  await editor.clickMenuItem('Edit', 'Undo');
  await expect(search).toHaveValue('');
  await search.press('Escape');
  await expect(search).toBeFocused();
  await expect(search).toHaveAttribute('aria-expanded', 'false');
  await expect(explorer.nodes('Actor')).toHaveCount(1);
  await editor.clickMenuItem('Edit', 'Undo');
  await expect(explorer.nodes('Actor')).toHaveCount(0);

  await nameInput.fill('renamed');
  await nameInput.press('Enter');
  await expect(nameInput).toBeFocused();
  await expect(explorer.selectedNodes()).toHaveText('renamed');
  await nameInput.press('x');
  await expect(nameInput).toHaveValue('renamedx');
  await editor.clickMenuItem('Edit', 'Undo');
  await expect(nameInput).toHaveValue('renamed');
  await nameInput.press('Enter');
  await editor.pressHistoryShortcut('undo');
  await expect(explorer.selectedNodes()).toHaveText('background_1');
  await expect(nameInput).toHaveValue('background_1');
});

test('Undo stays in the tag draft and moves to the list on confirmation', async ({
  editor,
}) => {
  const { explorer, inspector } = editor;
  await explorer.select('background_1');
  const panel = await inspector.addComponent('Spawner');
  const elements = panel.getByRole('combobox', { name: /^Elements/ });
  const tags = panel.getByRole('combobox', { name: /^Tags/ });
  const name = editor.window.getByRole('textbox', { name: 'Name' });

  await name.fill('spawner');
  await name.press('Enter');
  await elements.click();
  await elements.press('Enter');
  await expect(panel.getByTitle('Fire', { exact: true })).toBeVisible();
  await editor.pressHistoryShortcut('undo');
  await expect(panel.getByTitle('Fire', { exact: true })).toHaveCount(0);
  await elements.press('Escape');

  await tags.press('b');
  await editor.pressHistoryShortcut('undo');
  await expect(tags).toHaveValue('');
  await editor.pressHistoryShortcut('undo');
  await editor.pressHistoryShortcut('redo');
  await expect(tags).toHaveValue('b');
  await expect(name).toHaveValue('spawner');

  await tags.press('Enter');
  await expect(panel.getByTitle('b', { exact: true })).toBeVisible();
  await editor.pressHistoryShortcut('undo');
  await expect(panel.getByTitle('b', { exact: true })).toHaveCount(0);
});
