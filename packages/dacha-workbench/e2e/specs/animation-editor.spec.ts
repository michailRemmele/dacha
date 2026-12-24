import { test, expect } from '../fixtures';
import type { Editor } from '../pages/editor';

const openAnimationEditor = async ({
  explorer,
  window,
}: Editor): Promise<void> => {
  await explorer.openTab('Assets');
  await explorer.expand('Animation');
  await explorer.select('Player animation');
  await window.getByRole('button', { name: 'Open Animation Editor' }).click();
};

test.describe('empty project', () => {
  test.use({
    game: {
      startSceneId: 's',
      scenes: [{ id: 's', name: 'Empty', actors: [] }],
      assets: [],
      templates: [],
      systems: [],
      globalOptions: [],
    },
  });

  test('redo restores a copied animation with its latest edits', async ({
    editor,
  }) => {
    const { explorer, window } = editor;
    await explorer.openTab('Assets');
    await explorer.addAsset('Animation');
    await explorer.selectBranch(['Animation', 'animation']);
    const open = window.getByRole('button', { name: 'Open Animation Editor' });
    const dialog = window.getByRole('dialog', { name: 'Animation Editor' });
    const close = dialog.getByRole('button', { name: 'Close', exact: true });
    await open.click();
    await dialog.getByTitle('Add New State').click();
    await close.click();

    await explorer.copy();
    await explorer.paste();
    await explorer.select('animation 2');
    await open.click();
    await dialog.getByText('State', { exact: true }).first().click();
    const name = dialog.getByRole('textbox', { name: 'Name' });
    await name.fill('Run');
    await name.press('Enter');
    await close.click();

    await editor.undo();
    await expect(explorer.nodes('animation 2')).toHaveCount(0);
    await editor.redo();
    await editor.save();
    await expect
      .poll(async () => (await editor.readProject()).assets)
      .toMatchObject([
        { name: 'animation', data: { states: [{ name: 'State' }] } },
        { name: 'animation 2', data: { states: [{ name: 'Run' }] } },
      ]);
  });
});

test('animation edits use their own undo and redo while the editor is open', async ({
  editor,
}) => {
  const errors = editor.collectErrors();
  await openAnimationEditor(editor);
  const dialog = editor.window.getByRole('dialog', {
    name: 'Animation Editor',
  });
  const state = dialog.getByText('State', { exact: true });
  await expect(dialog).toBeVisible();
  await expect(state).toHaveCount(0);
  await dialog.getByTitle('Add New State').click();
  await expect(state).toBeVisible();
  await editor.undo();
  await expect(state).toHaveCount(0);
  await editor.redo();
  await expect(state).toBeVisible();
  expect(errors).toEqual([]);
});

test('screenshot: animation editor open', async ({ editor }) => {
  await openAnimationEditor(editor);

  const dialog = editor.window.getByRole('dialog', {
    name: 'Animation Editor',
  });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveScreenshot('animation-editor-open.png');
});

test('closing the animation editor keeps changes and discards its history', async ({
  editor,
}) => {
  await openAnimationEditor(editor);
  const dialog = editor.window.getByRole('dialog', {
    name: 'Animation Editor',
  });
  await dialog.getByTitle('Add New State').click();
  const state = dialog.getByText('State', { exact: true }).first();
  await state.click();
  const initial = dialog.getByTitle('Set as initial');
  await initial.click();
  await editor.undo();
  await editor.undo();
  await expect(state).toHaveCount(0);
  await expect(initial).toBeDisabled();
  await editor.redo();
  await editor.redo();
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await editor.window
    .getByRole('button', { name: 'Open Animation Editor' })
    .click();
  await expect(state).toBeVisible();
  await editor.undo();
  await expect(state).toBeVisible();
});

test('deleting the initial state clears the saved selection and undo restores it', async ({
  editor,
}) => {
  await openAnimationEditor(editor);
  const dialog = editor.window.getByRole('dialog', {
    name: 'Animation Editor',
  });
  const states = dialog
    .locator('header')
    .filter({ has: editor.window.getByTitle('Add New State') });
  const initial = dialog.getByText('(Initial State)', { exact: true });

  await dialog.getByText('Idle', { exact: true }).click();
  await states.getByTitle('Delete').click();
  await expect(initial).toHaveCount(0);
  await editor.undo();
  await expect(initial).toBeVisible();
  await editor.redo();
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  await editor.save();

  await expect
    .poll(async () => {
      const game = await editor.readProject();
      const machine = game.assets.find((asset) => asset.kind === 'animation');
      return machine?.data.initialState;
    })
    .toBe('');
});

test('a frame moved into a copied animation can be deleted separately', async ({
  editor,
}) => {
  await openAnimationEditor(editor);
  const dialog = editor.window.getByRole('dialog', {
    name: 'Animation Editor',
  });
  const states = dialog
    .locator('header')
    .filter({ has: editor.window.getByTitle('Add New State') });
  const timeline = dialog
    .locator('header')
    .filter({ has: editor.window.getByTitle('Add New Frame') });
  const first = dialog.getByText('Frame 0', { exact: true });
  const last = dialog.getByText('Frame 3', { exact: true });

  await dialog.getByText('Run', { exact: true }).click();
  await states.getByTitle('Copy').click();
  await first.click();
  await states.getByTitle('Paste').click();
  await first.click();
  await timeline.getByTitle('Cut').click();
  await dialog.getByText('Run 2', { exact: true }).click();
  await timeline.getByTitle('Paste').click();

  await last.click();
  await expect(last).toHaveAttribute('aria-pressed', 'true');
  await expect(first).toHaveAttribute('aria-pressed', 'false');
  await timeline.getByTitle('Delete').click();
  await expect(last).toHaveCount(0);
  await expect(first).toBeVisible();
  await editor.undo();
  await expect(last).toBeVisible();
});
