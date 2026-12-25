import { test, expect } from '../fixtures';

test.beforeEach(async ({ editor }) => {
  await editor.explorer.expand('space-level');
  await editor.explorer.select('background_1');
});

test('saving on window blur keeps the actor rename and both directions of history', async ({
  editor,
}) => {
  const nameInput = editor.window.getByRole('textbox', { name: 'Name' });
  await nameInput.fill('Sky');
  await nameInput.press('Enter');
  await nameInput.fill('Sunset');
  await nameInput.blur();
  await expect(editor.explorer.selectedNodes()).toHaveText('Sunset');
  await editor.undo();
  await expect(nameInput).toHaveValue('Sky');

  await editor.window.evaluate(() => window.dispatchEvent(new Event('blur')));
  const saved = await editor.readProject();
  expect(
    saved.scenes
      .find((scene) => scene.name === 'space-level')
      ?.actors.some((actor) => actor.name === 'Sky'),
  ).toBe(true);

  await editor.undo();
  await expect(nameInput).toHaveValue('background_1');
  await editor.redo();
  await expect(nameInput).toHaveValue('Sky');
  await editor.redo();
  await expect(editor.explorer.selectedNodes()).toHaveText('Sunset');
});

test('multiline text and font size steps undo separately', async ({
  editor,
}) => {
  const { inspector } = editor;
  await inspector.pick(
    inspector.root.getByRole('combobox').last(),
    'BitmapText',
  );
  const panel = inspector.panel('Bitmap Text');
  const text = panel.getByRole('textbox', { name: 'Text' });
  const size = panel.getByRole('spinbutton', { name: /^Font Size/ });
  const original = await text.inputValue();

  await text.fill('One');
  await text.press('Enter');
  await text.pressSequentially('Two');
  await size.hover();
  await panel.getByRole('button', { name: 'Increase Value' }).click();
  await expect(size).toHaveValue('11');
  await size.press('ArrowUp');
  await expect(size).toHaveValue('12');

  await editor.pressHistoryShortcut('undo');
  await expect(size).toHaveValue('11');
  await editor.pressHistoryShortcut('undo');
  await expect(size).toHaveValue('10');
  await editor.pressHistoryShortcut('undo');
  await expect(text).toHaveValue(original);
  await editor.pressHistoryShortcut('redo');
  await expect(text).toHaveValue('One\nTwo');
});
