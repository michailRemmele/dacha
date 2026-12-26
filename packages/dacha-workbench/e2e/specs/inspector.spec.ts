import { test, expect } from '../fixtures';

test('component widget expands and collapses on header click', async ({
  editor,
}) => {
  const { explorer, inspector } = editor;
  await explorer.expand('space-level');
  await explorer.select('background_1');

  const header = inspector.header('Transform');
  const panel = inspector.panel('Transform');

  await header.click();
  await expect(panel).toHaveClass(/ant-collapse-item-active/);

  await header.click();
  await expect(panel).not.toHaveClass(/ant-collapse-item-active/);
});

test('screenshot: inspector widget expanded', async ({ editor }) => {
  const { explorer, inspector } = editor;
  await explorer.expand('space-level');
  await explorer.select('background_1');

  await inspector.expand('Transform');

  await expect(inspector.root).toHaveScreenshot(
    'inspector-widget-expanded.png',
  );
});

test('inspector tabs switch between Systems and Project settings', async ({
  editor,
}) => {
  await editor.inspector.openTab('Systems');
  await expect(editor.window.getByText('Add System')).toBeVisible();

  await editor.inspector.openTab('Project settings');
  await expect(editor.window.getByText('Global Options')).toBeVisible();
  const settings = editor.inspector.root;
  await settings.getByText('Performance', { exact: true }).click();
  await expect(
    settings.getByRole('spinbutton', { name: /^Fixed Update Rate/ }),
  ).toHaveAccessibleDescription(/Fixed updates per second/);
});

test('start scene selection and adding a system share project history', async ({
  editor,
}) => {
  const { inspector } = editor;
  const before = await editor.readProject();
  const level = before.scenes.find((scene) => scene.name === 'island-level')!;
  await inspector.openTab('Project settings');
  const startScene = inspector.root.getByRole('combobox', {
    name: /^Start Scene/,
  });
  await expect(startScene).toHaveAccessibleDescription(
    /first scene the game loads/,
  );
  await inspector.pick(startScene, level.name);
  await editor.save();
  await expect
    .poll(async () => (await editor.readProject()).startSceneId)
    .toBe(level.id);
  await inspector.openTab('Systems');
  const picker = inspector.root.getByRole('combobox').last();
  await picker.fill('Animator');
  await picker.press('Enter');
  await expect(inspector.header('Animator')).toBeVisible();
  await expect(picker).toHaveAttribute('aria-expanded', 'false');
  await expect(picker).toHaveValue('');
  await expect(picker).toBeFocused();
  await editor.pressHistoryShortcut('undo');
  await expect(inspector.header('Animator')).toHaveCount(0);
  await editor.pressHistoryShortcut('redo');
  await expect(inspector.header('Animator')).toBeVisible();

  const grip = inspector
    .panel('Animator')
    .locator('[aria-roledescription="sortable"]');
  await grip.press('Space');
  await expect(grip).toHaveAttribute('aria-pressed', 'true');
  // dnd-kit registers its keyboard listener in a timer after starting the drag.
  await editor.window.evaluate(
    () => new Promise<void>((resolve) => setTimeout(resolve, 0)),
  );
  await editor.window.keyboard.press('ArrowUp');
  await editor.undo();
  await editor.window.keyboard.press('Escape');
  await expect(inspector.header('Animator')).toHaveCount(1);
  await editor.undo();
  await expect(inspector.header('Animator')).toHaveCount(0);
  await editor.undo();
  await editor.save();
  await expect
    .poll(async () => (await editor.readProject()).startSceneId)
    .toBe(before.startSceneId);
  await editor.redo();
  await editor.redo();
  await editor.save();
  await expect
    .poll(async () => (await editor.readProject()).systems.at(-1)?.name)
    .toBe('Animator');
});

test('collision settings undo the matrix edit and the new layer separately', async ({
  editor,
}) => {
  const { inspector } = editor;
  await inspector.openTab('Project settings');
  await inspector.root.getByText('Physics', { exact: true }).click();
  const matrix = inspector.root.getByText('Collision Matrix', { exact: true });
  await expect(matrix).not.toHaveAttribute('title');
  await expect(inspector.root.locator('.ant-motion-collapse')).toHaveCount(0);
  await matrix.hover();
  await expect(editor.window.getByRole('tooltip')).toContainText(
    'allow collisions',
  );
  const addLayer = inspector.root.getByRole('button', {
    name: 'Add Collision Layer',
  });
  await addLayer.click();
  const pair = inspector.root.getByTitle('default ✕ layer', { exact: true });
  const checkbox = pair.getByRole('checkbox');
  await expect(checkbox).toBeChecked();
  await checkbox.uncheck();
  await expect(checkbox).not.toBeChecked();
  await editor.undo();
  await expect(checkbox).toBeChecked();
  await editor.undo();
  await expect(pair).toHaveCount(0);
  await editor.redo();
  await editor.redo();
  await expect(checkbox).not.toBeChecked();
});
