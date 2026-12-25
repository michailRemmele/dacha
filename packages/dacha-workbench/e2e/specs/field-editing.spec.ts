import { test, expect } from '../fixtures';

test.beforeEach(async ({ editor }) => {
  await editor.explorer.expand('space-level');
  await editor.explorer.select('background_1');
});

test('an actor rename updates Explorer and survives blur and reload with fresh history', async ({
  editor,
}) => {
  const nameInput = editor.window.getByRole('textbox', { name: 'Name' });
  await nameInput.fill('renamed_background');
  await nameInput.blur();

  await expect(editor.explorer.nodes('renamed_background')).toHaveCount(1);
  await expect(editor.explorer.nodes('background_1')).toHaveCount(0);

  await editor.window.evaluate(() => window.dispatchEvent(new Event('blur')));
  const saved = await editor.readProject();
  expect(
    saved.scenes
      .find((scene) => scene.name === 'space-level')
      ?.actors.some((actor) => actor.name === 'renamed_background'),
  ).toBe(true);

  await editor.window.reload();
  await editor.explorer.expand('space-level');
  await expect(editor.explorer.nodes('renamed_background')).toHaveCount(1);
  await editor.undo();
  await editor.save();
  await expect.poll(() => editor.readProject()).toEqual(saved);
  await expect(editor.explorer.nodes('renamed_background')).toHaveCount(1);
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
