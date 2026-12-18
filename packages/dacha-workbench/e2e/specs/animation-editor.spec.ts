import { test, expect } from '../fixtures';
import type { Editor } from '../pages/editor';

const openAnimationEditor = async ({
  explorer,
  inspector,
  window,
}: Editor): Promise<void> => {
  await explorer.openTab('Templates');
  await explorer.select('player');

  await inspector.header('Animatable').click();
  await window.getByRole('button', { name: 'Open Animation Editor' }).click();
};

test('opening the animation editor from the Animatable widget', async ({
  editor,
}) => {
  await openAnimationEditor(editor);

  await expect(
    editor.window.getByRole('dialog', { name: 'Animation Editor' }),
  ).toBeVisible();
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
      const player = game.templates.find(
        (template) => template.name === 'player',
      );
      const machine = player?.components?.find(
        (component) => component.name === 'Animatable',
      );
      return machine?.config.initialState;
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
