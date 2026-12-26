import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect } from '../fixtures';
import type { Editor } from '../pages/editor';

// Keep the menu taller than the window even without a schema.
const legacyKeys = Object.fromEntries(
  Array.from({ length: 30 }, (_, index) => [`legacy${index}`, index]),
);

test.use({
  game: {
    startSceneId: 's',
    scenes: [
      {
        id: 's',
        name: 'Level',
        actors: [
          {
            id: 'a',
            name: 'Player',
            templateId: 'base',
            overrides: {
              '': {
                components: {
                  Collider: { type: 'circle', radius: 12 },
                  Health: { points: 150 },
                  Legacy: { 'old.key': 1, ...legacyKeys },
                },
              },
            },
          },
        ],
      },
    ],
    templates: [
      {
        id: 'base',
        name: 'Base',
        children: [],
        components: [
          { name: 'Collider', config: { type: 'box' } },
          { name: 'Health', config: { points: 80 } },
          { name: 'Legacy', config: {} },
          {
            name: 'Behaviors',
            config: {
              list: [{ id: 'b', name: 'Wobble', options: { amplitude: 3 } }],
            },
          },
          { name: 'Spawner', config: { levels: ['s'] } },
          {
            name: 'Mesh',
            config: { material: { name: 'Ripple', options: { frequency: 2 } } },
          },
          { name: 'Animatable', config: { animation: 'idle' } },
        ],
      },
    ],
    assets: ['idle', 'run'].map((id) => ({
      id,
      name: id,
      kind: 'animation',
      data: { states: [], initialState: '' },
    })),
    systems: [],
    globalOptions: [],
  },
});

test.beforeEach(async ({ editor }) => {
  await editor.explorer.selectBranch(['Level', 'Player']);
});

async function readOverrides(editor: Editor, name: string): Promise<unknown> {
  const { scenes } = await editor.readProject();
  return scenes[0].actors[0].overrides?.['']?.components?.[name];
}

test('reverting the type keeps the hidden radius available in Overrides', async ({
  editor,
}) => {
  const { inspector } = editor;
  const panel = await inspector.expand('Collider');
  const radius = panel.getByRole('spinbutton', { name: /^Radius/ });
  await expect(radius).toHaveValue('12');

  const type = panel.getByRole('combobox', { name: /^Type/ });
  await inspector.choose(type, 'box');
  await type.blur();
  await editor.save();
  await expect
    .poll(() => readOverrides(editor, 'Collider'))
    .toEqual({ type: 'box' });
  await editor.undo();
  await expect(radius).toHaveValue('12');

  const caption = panel.getByText('Radius', { exact: true });
  await expect(caption).not.toHaveAttribute('title');
  await caption.hover();
  const help = editor.window.getByRole('tooltip');
  await expect(help).toContainText('Radius of the circle');
  await panel.getByRole('button', { name: 'Revert Radius' }).hover();
  await expect(help).toBeHidden();

  await panel.getByText('Type', { exact: true }).hover();
  await panel.getByRole('button', { name: 'Revert Type' }).click();
  await expect(radius).toHaveCount(0);
  await expect(panel.getByText('Size', { exact: true })).toBeVisible();

  const menu = await inspector.openOverrides('Collider');
  await menu.getByRole('menuitem', { name: 'Radius' }).click();
  await editor.save();
  await expect.poll(() => readOverrides(editor, 'Collider')).toEqual({});

  await inspector.choose(type, 'circle');
  await expect(radius).toHaveValue('5');
});

test('a reverted vector missing from the base can be edited one axis at a time', async ({
  editor,
}) => {
  const { inspector } = editor;
  const panel = await inspector.expand('Collider');
  await inspector.choose(
    panel.getByRole('combobox', { name: /^Type/ }),
    'segment',
  );
  await panel.getByRole('button', { name: 'Revert Point 1' }).press('Enter');
  const coordinates = panel.getByRole('spinbutton');
  await expect(coordinates.first()).toHaveValue('');

  const y = coordinates.nth(1);
  await y.fill('6');
  await y.blur();
  await editor.save();
  await expect
    .poll(() => readOverrides(editor, 'Collider'))
    .toMatchObject({
      point1: { x: -5, y: 6 },
    });
  await editor.undo();
  await expect(y).toHaveValue('');

  await expect(coordinates.first()).toHaveAccessibleDescription(
    /^Start of the segment/,
  );
  await expect(y).toHaveAccessibleDescription(/^Start of the segment/);
  await coordinates.first().press('Tab');
  await expect(y).toBeFocused();
  const help = editor.window.getByRole('tooltip');
  await expect(help).toHaveCount(0);
  await panel.getByText('Point 2', { exact: true }).hover();
  await expect(help).toContainText('End of the segment');
  await expect(y).toBeFocused();
  await y.fill('8');
  await y.press('Escape');
  await expect(help).toBeHidden();
  await expect(y).toHaveValue('');
  await expect(coordinates.first()).toHaveValue('');
  await editor.redo();
  await expect(y).toHaveValue('6');
});

test('the color picker blocks project Undo until it accepts the color on Enter', async ({
  editor,
}) => {
  const panel = await editor.inspector.expand('Collider');
  const radius = panel.getByRole('spinbutton', { name: /^Radius/ });
  await radius.fill('14');
  await radius.press('Enter');

  const swatch = panel.locator('.ant-color-picker-color-block-inner');
  const original = await swatch.evaluate(
    (node) => getComputedStyle(node).backgroundColor,
  );
  await swatch.click();
  await editor.window.locator('.ant-color-picker-palette').first().click();
  await editor.undo();
  await expect(radius).toHaveValue('14');

  const hex = editor.window.locator('.ant-popover').getByRole('textbox');
  await hex.fill('112233');
  await hex.press('Enter');
  await expect(hex).toBeHidden();

  const revert = panel.getByRole('button', { name: 'Revert Debug Color' });
  await expect(revert).toBeAttached();
  await expect(swatch).toHaveCSS('background-color', 'rgb(17, 34, 51)');

  await panel.getByText('Debug Color', { exact: true }).hover();
  await revert.click();
  await expect(swatch).toHaveCSS('background-color', original);
  await editor.undo();
  await expect(swatch).toHaveCSS('background-color', 'rgb(17, 34, 51)');
  await editor.undo();
  await expect(swatch).toHaveCSS('background-color', original);
  await expect(revert).toHaveCount(0);
});

test('rebuilding the extension after a JSDoc edit updates help without clearing Redo', async ({
  editor,
}) => {
  const panel = await editor.inspector.expand('Health');
  const points = panel.getByRole('spinbutton', { name: /^Points/ });
  await points.fill('120');
  await points.press('Enter');
  await editor.undo();
  await expect(points).toHaveValue('150');
  await editor.save();
  const saved = await editor.readProject();

  const project = await editor.app.evaluate(() => process.env.ORIGINAL_CWD!);
  const component = join(project, 'fixture/src/health.component.ts');
  const original = readFileSync(component, 'utf8');

  await points.focus();
  for (const text of ['Initial health.', 'Starting hit points.', '']) {
    const source = text
      ? original.replace('@DefineField', `/** ${text} */\n  @DefineField`)
      : original;

    // Give the extension rebuild its own timeout before checking the UI.
    const reload = editor.window.waitForResponse('**/extension.js', {
      timeout: 15_000,
    });
    writeFileSync(component, source);
    await reload;

    await expect(points).toHaveAccessibleDescription(text);
    await expect(points).toBeFocused();
  }

  await points.blur();
  await editor.save();
  await expect.poll(() => editor.readProject()).toEqual(saved);
  await editor.redo();
  await expect(points).toHaveValue('120');
});

test('Restore keeps the old Health override and Revert reads the current base', async ({
  editor,
}) => {
  const { inspector, explorer } = editor;
  const panel = await inspector.expand('Health');
  const points = panel.getByRole('spinbutton', { name: /^Points/ });
  const restore = inspector.restoreButton('Health');

  await expect(points).toHaveValue('150');
  await inspector.removeButton('Health').press('Enter');
  await expect(panel).toHaveCount(0);
  await expect(
    inspector.root.getByText(/^(Collider|Health|Legacy)$/),
  ).toHaveText(['Collider', 'Health', 'Legacy']);

  await inspector.root
    .getByRole('button', { name: 'Open template Base' })
    .click();
  await expect(explorer.selectedNodes()).toHaveText('Base');
  await points.fill('120');
  await points.blur();

  await explorer.openTab('Scenes');
  await explorer.select('Player');
  await restore.press('Enter');
  await expect(points).toHaveValue('150');
  await panel.getByRole('button', { name: 'Revert Points' }).press('Enter');
  await expect(points).toHaveValue('120');
  await editor.undo();
  await expect(points).toHaveValue('150');
  await editor.undo();
  await expect(restore).toBeVisible();
});

test('Add Component replaces removed Health and preserves the original through reload', async ({
  editor,
}) => {
  const { inspector } = editor;
  const remove = inspector.removeButton('Health');
  const restore = inspector.restoreButton('Health');
  await remove.press('Enter');
  await expect(restore).toBeVisible();

  const panel = await inspector.addComponent('Health');
  const points = panel.getByRole('spinbutton', { name: /^Points/ });
  await expect(points).toHaveValue('100');
  await expect(
    panel.getByRole('button', { name: 'Revert Points' }),
  ).toHaveCount(0);
  await expect(restore).toHaveCount(0);
  await points.fill('44');
  await points.blur();
  await editor.save();
  await expect
    .poll(
      async () =>
        (await editor.readProject()).scenes[0].actors[0].overrides?.[''],
    )
    .toMatchObject({
      components: { Health: { points: 150 } },
      removedComponents: ['Health'],
      addedComponents: [
        { name: 'Health', config: { points: 44, regenerates: false } },
      ],
    });

  await editor.waitForCacheSave();
  await editor.window.reload();
  await expect(
    panel.getByRole('img', { name: 'Added component' }),
  ).toBeVisible();
  await expect(points).toHaveValue('44');
  await remove.press('Enter');
  await expect(restore).toBeVisible();
  await editor.undo();
  await expect(points).toHaveValue('44');
  await editor.redo();
  await restore.click();
  await expect(points).toHaveValue('150');
});

test('a restored component without a schema can revert a dotted key on its own', async ({
  editor,
}) => {
  const { inspector } = editor;
  await inspector.removeButton('Legacy').press('Enter');
  await expect(inspector.panel('Legacy')).toHaveCount(0);
  await inspector.restoreButton('Legacy').click();

  const menu = await inspector.openOverrides('Legacy');
  const first = menu.getByRole('menuitem', { name: 'old.key' });
  const last = menu.getByRole('menuitem', { name: 'Revert all' });
  await expect(first).toBeFocused();
  await first.press('End');
  await expect(last).toBeFocused();
  await expect(last).toBeInViewport({ ratio: 1 });
  await last.press('Home');
  await expect(first).toBeFocused();
  await first.press('Enter');
  await editor.save();
  await expect.poll(() => readOverrides(editor, 'Legacy')).toEqual(legacyKeys);
});

test('an extension editing a script option offers Revert on the whole list', async ({
  editor,
}) => {
  const panel = await editor.inspector.expand('Behaviors');
  await expect(panel.getByRole('combobox').last()).toHaveAccessibleDescription(
    /^The behaviors of the actor/,
  );
  await panel.getByText('Wobble', { exact: true }).click();
  await panel.getByTestId('wobble-preset').click();
  const amplitude = panel.getByRole('spinbutton', { name: /^Amplitude/ });
  await expect(amplitude).toHaveValue('11');

  await panel.getByText('List', { exact: true }).hover();
  const revert = panel.getByRole('button', { name: /^Revert / });
  await expect(revert).toHaveAccessibleName('Revert List');
  await revert.click();
  await expect(amplitude).toHaveValue('3');
  await expect(revert).toHaveCount(0);
});

test('an empty reference list can be reverted from its label', async ({
  editor,
}) => {
  const panel = await editor.inspector.expand('Spawner');
  await panel.getByTestId('reference-entry-delete').click();
  await panel.getByRole('button', { name: 'Revert Levels' }).press('Enter');
  await expect(panel.getByTitle('Level', { exact: true })).toBeVisible();
});

test('clearing an inherited shader keeps Revert on the material field', async ({
  editor,
}) => {
  const { inspector } = editor;
  const panel = await inspector.expand('Mesh');
  await panel.getByTitle('Material', { exact: true }).click();
  const frequency = panel.getByRole('spinbutton', { name: /^Frequency/ });
  await frequency.fill('7');
  await frequency.blur();
  const revert = panel.getByRole('button', { name: /^Revert / });
  await expect(revert).toHaveAccessibleName('Revert Material');

  const material = panel.getByRole('combobox', { name: /^Material/ });
  await expect(material).toHaveAccessibleDescription(/mesh shader/);
  await inspector.choose(material, '[none]');
  await expect(frequency).toHaveCount(0);
  await editor.save();
  await expect
    .poll(() => readOverrides(editor, 'Mesh'))
    .toEqual({ material: null });

  const menu = await inspector.openOverrides('Mesh');
  const item = menu.getByRole('menuitem', { name: 'Material', exact: true });
  await expect(item).toBeFocused();
  await item.press('Escape');
  await panel.locator('label').getByText('Material', { exact: true }).hover();
  await revert.click();
  await expect(frequency).toHaveValue('2');
});

test('Undo and Redo follow the scene edit, Animation reference, state and Revert in order', async ({
  editor,
}) => {
  const { inspector, explorer, window } = editor;
  const health = await inspector.expand('Health');
  const points = health.getByRole('spinbutton', { name: /^Points/ });
  await points.fill('120');
  await points.press('Enter');

  const panel = await inspector.expand('Animatable');
  await inspector.choose(panel.getByRole('combobox'), 'run');
  await editor.save();
  await expect
    .poll(() => readOverrides(editor, 'Animatable'))
    .toEqual({
      animation: 'run',
    });
  const linked = await editor.readProject();
  expect(linked.assets).toMatchObject([
    { id: 'idle', data: { states: [] } },
    { id: 'run', data: { states: [] } },
  ]);

  await explorer.openTab('Assets');
  await explorer.selectBranch(['Animation', 'run']);
  await window.getByRole('button', { name: 'Open Animation Editor' }).click();
  const dialog = window.getByRole('dialog', { name: 'Animation Editor' });
  await dialog.getByTitle('Add New State').click();
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();

  await explorer.openTab('Scenes');
  await explorer.select('Player');

  await panel.getByText('Animation', { exact: true }).hover();
  await panel.getByRole('button', { name: 'Revert Animation' }).click();
  await expect(panel).toContainText('idle');
  await editor.save();
  await expect.poll(() => readOverrides(editor, 'Animatable')).toEqual({});
  const reverted = await editor.readProject();
  expect(reverted.assets[0]).toEqual(linked.assets[0]);
  expect(reverted.assets[1]).toMatchObject({
    id: 'run',
    data: { states: [{ name: 'State' }] },
  });

  const edited = { ...linked, assets: reverted.assets };
  const expectSaved = async (expected: typeof linked): Promise<void> => {
    await editor.save();
    await expect.poll(() => editor.readProject()).toEqual(expected);
  };

  await editor.undo();
  await expect(panel).toContainText('run');
  await expectSaved(edited);
  await editor.undo();
  await expectSaved(linked);
  await editor.undo();
  await expect(panel).toContainText('idle');
  await expect(points).toHaveValue('120');
  await editor.undo();
  await expect(points).toHaveValue('150');
  await editor.save();
  await expect
    .poll(() => readOverrides(editor, 'Health'))
    .toEqual({ points: 150 });
  expect(await readOverrides(editor, 'Animatable')).toBeUndefined();

  await editor.redo();
  await expect(points).toHaveValue('120');
  await editor.redo();
  await expect(panel).toContainText('run');
  await expectSaved(linked);
  await editor.redo();
  await expectSaved(edited);
  await editor.redo();
  await expect(panel).toContainText('idle');
  await expectSaved(reverted);
});
