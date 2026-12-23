import type { Locator } from '@playwright/test';
import type { ActorOverride, GameDefinition } from 'dacha';
import { test, expect } from '../fixtures';
import { templateProject } from '../fixtures/template-project';
import { selectBeacon } from '../fixtures/select-beacon';

test.use({ game: templateProject });

test('scene placement stays linked while Transform can revert every field', async ({
  editor,
}) => {
  const { explorer, inspector } = editor;
  await explorer.selectBranch(['Village', 'First house']);
  const house = explorer.nodes('First house');
  const linked = 'Linked to a template First house';
  await expect(house).toHaveAccessibleName(linked);

  const panel = await inspector.expand('Transform');
  const x = panel.getByRole('spinbutton').first();
  const rotation = panel.getByRole('spinbutton').nth(2);
  const revert = panel.getByRole('button', { name: 'Revert Offset' });
  await expect(revert).toBeAttached();
  await x.fill('24');
  await x.press('Enter');
  await expect(house).toHaveAccessibleName(linked);

  await rotation.fill('15');
  await rotation.press('Enter');
  await expect(house).toHaveAccessibleName(
    'Linked to a template with local changes First house',
  );
  const menu = await inspector.openOverrides('Transform');
  await menu.getByRole('menuitem', { name: 'Rotation', exact: true }).click();
  await expect(house).toHaveAccessibleName(linked);
  await expect(x).toHaveValue('24');

  await inspector.openOverrides('Transform');
  await menu.getByRole('menuitem', { name: 'Revert all' }).click();
  await expect(revert).toHaveCount(0);
  await expect(x).toHaveValue('0');
  await expect(house).toHaveAccessibleName(linked);
});

test('Inspector reverts inherited Transform fields from the row and collapsed header', async ({
  editor,
}) => {
  const { inspector, window } = editor;
  await selectBeacon(editor);

  const panel = inspector.panel('Transform');
  const more = panel.getByRole('button', {
    name: 'Overrides for Transform',
    exact: true,
  });
  const header = inspector.header('Transform');
  const item = (name: string): Locator =>
    window.getByRole('menuitem', { name, exact: true });

  await expect(more).toHaveCSS('opacity', '0');
  await header.hover();
  await expect(more).toHaveCSS('opacity', '1');
  await more.click();
  await item('Offset').hover();
  await expect(more).toHaveCSS('opacity', '1');
  await more.click();
  await expect(window.getByRole('menu')).toHaveCount(0);

  await more.press('Enter');
  await expect(item('Offset')).toBeFocused();
  await window.keyboard.press('Escape');
  await expect(window.getByRole('menu')).toHaveCount(0);
  await expect(more).toBeFocused();
  await expect(panel).not.toHaveClass(/ant-collapse-item-active/);

  await inspector.expand('Transform');
  const x = panel.getByRole('spinbutton').first();
  const rotation = panel.getByRole('spinbutton').nth(2);
  await rotation.fill('15');
  await rotation.press('Enter');
  await expect(rotation).toBeFocused();

  const revertRotation = panel.getByRole('button', { name: 'Revert Rotation' });

  const isRevertVisible = (): Promise<boolean> =>
    revertRotation.evaluate((button) =>
      button.checkVisibility({ opacityProperty: true }),
    );

  await expect.poll(isRevertVisible).toBe(true);
  await rotation.blur();
  await expect.poll(isRevertVisible).toBe(false);

  const offset = panel.getByText('Offset', { exact: true });
  await offset.hover();
  const revert = panel.getByRole('button', { name: 'Revert Offset' });
  await revert.click();
  await expect(x).toHaveValue('0');
  await expect(rotation).toHaveValue('15');
  await editor.undo();
  await expect(x).toHaveValue('-200');

  await header.hover();
  await more.click();
  await expect(item('Rotation')).toBeVisible();
  await item('Revert all').click();
  await expect(more).toHaveCount(0);
  await expect(x).toHaveValue('0');
  await expect(rotation).toHaveValue('0');
  await editor.undo();
  await expect(x).toHaveValue('-200');
  await expect(rotation).toHaveValue('15');

  await header.click();
  await more.click();
  await item('Rotation').click();
  await expect(panel).not.toHaveClass(/ant-collapse-item-active/);
  await inspector.expand('Transform');
  await expect(rotation).toHaveValue('0');
  await x.focus();
  await revert.press('Enter');
  await expect(more).toHaveCount(0);

  // Smoke has no explicit Transform once the last override is gone.
  await expect(panel).toBeVisible();
  await expect(inspector.removeButton('Transform')).toHaveCount(0);
  await expect(panel.getByRole('img', { name: 'Added component' })).toHaveCount(
    0,
  );
});

test('canvas and Explorer edits of an inherited Transform save identical JSON in one history', async ({
  editor,
}) => {
  const { explorer, inspector, canvas, window } = editor;
  const errors = editor.collectErrors();
  await selectBeacon(editor);
  const saved = (): Promise<GameDefinition> => editor.readProject();
  await editor.save();
  await expect
    .poll(async () => (await saved()).globalOptions.length)
    .toBeGreaterThan(0);
  const original = await saved();
  const transform = await inspector.expand('Transform');
  const x = transform.getByRole('spinbutton').first();
  const initialX = await x.inputValue();
  await canvas.drag([0.5, 0.5], [0.55, 0.5]);
  await expect(x).not.toHaveValue(initialX);
  await expect(
    transform.getByRole('button', { name: 'Revert Offset' }),
  ).toBeAttached();
  const movedX = await x.inputValue();
  const moved = structuredClone(original);
  moved.scenes[0].actors[1].overrides![
    'n-side-torch/n-smoke'
  ]!.components!.Transform.offset = { x: Number(movedX), y: 0 };
  await editor.save();
  await expect.poll(saved).toEqual(moved);
  await editor.undo();
  await expect(x).toHaveValue(initialX);
  await editor.save();
  await expect.poll(saved).toEqual(original);

  await explorer.select('Village');
  await explorer.select('Beacon');
  await expect(x).toHaveValue(initialX);
  await x.fill(movedX);
  await x.blur();
  await expect(
    transform.getByRole('button', { name: 'Revert Offset' }),
  ).toBeAttached();
  await editor.save();
  await expect.poll(saved).toEqual(moved);
  const name = window.getByRole('textbox', { name: 'Name' });
  await name.fill('Renamed');
  await name.blur();
  await expect(explorer.nodes('Renamed')).toBeVisible();
  await editor.undo();
  await expect(explorer.nodes('Beacon')).toBeVisible();
  await expect(x).toHaveValue(movedX);
  await editor.save();
  await expect.poll(saved).toEqual(moved);
  await editor.undo();
  await expect(x).toHaveValue(initialX);
  await editor.save();
  await expect.poll(saved).toEqual(original);
  await editor.redo();
  await expect(x).toHaveValue(movedX);
  await editor.save();
  await expect.poll(saved).toEqual(moved);
  expect(errors).toEqual([]);
});

test('only the variant can restore a component it removed from a nested instance', async ({
  editor,
}) => {
  const { inspector, explorer } = editor;
  const restore = inspector.restoreButton('Audio Source');

  await selectBeacon(editor);
  await explorer.select('Variant flame');
  await expect(inspector.header('Sprite')).toBeVisible();
  await expect(restore).toHaveCount(0);

  await explorer.openTab('Templates');
  await explorer.selectBranch(['Lit house', 'Stand', 'Main torch']);
  await expect(
    inspector.root.getByRole('textbox', { name: 'Template', exact: true }),
  ).toHaveValue('Torch');
  await explorer.selectBranch(['Main torch', 'Burner', 'Variant flame']);
  await restore.click();
  await expect(inspector.header('Audio Source')).toBeVisible();

  await explorer.openTab('Scenes');
  await explorer.select('Variant flame');
  await expect(inspector.header('Audio Source')).toBeVisible();
  await editor.undo();
  await expect(inspector.header('Audio Source')).toHaveCount(0);
  await expect(restore).toHaveCount(0);
});

test('add and remove components of one instance with undo', async ({
  editor,
}) => {
  const { inspector } = editor;
  await selectBeacon(editor);
  const added = await inspector.addComponent('Health');
  const readEntry = async (): Promise<ActorOverride | undefined> =>
    (await editor.readProject()).scenes[0].actors[1].overrides?.[
      'n-side-torch/n-smoke'
    ];
  await editor.save();
  await expect.poll(readEntry).toMatchObject({
    addedComponents: expect.arrayContaining([
      expect.objectContaining({ name: 'Health' }),
    ]),
  });

  const badge = added.getByRole('img', { name: 'Added component' });
  await expect(badge).toBeVisible();
  await inspector.header('Health').hover();
  await inspector.removeButton('Health').click();
  await expect(inspector.header('Health')).toHaveCount(0);
  await inspector.header('Keyboard Control').hover();
  await inspector.removeButton('Keyboard Control').click();
  await expect(inspector.restoreButton('Keyboard Control')).toBeVisible();
  await editor.save();
  await expect
    .poll(readEntry)
    .toMatchObject({ removedComponents: ['KeyboardControl'] });
  await editor.undo();
  await expect(inspector.header('Keyboard Control')).toBeVisible();
  await editor.undo();
  await expect(badge).toBeVisible();
});
