import type { ActorDefinition } from 'dacha';
import { test, expect } from '../fixtures';
import { templateProject } from '../fixtures/template-project';
import { selectBeacon } from '../fixtures/select-beacon';

test.use({ game: templateProject });

test('template menu creates a variant of the clicked root and adds a local child', async ({
  editor,
}) => {
  const { explorer, window } = editor;
  await explorer.openTab('Templates');
  await explorer.select('Marker');
  await explorer.nodes('Torch').click({ button: 'right' });
  await window.getByRole('menuitem', { name: 'Create variant' }).click();
  await expect(explorer.nodes('Torch Variant')).toBeVisible();
  await editor.undo();
  await expect(explorer.nodes('Torch Variant')).toHaveCount(0);
  await editor.redo();
  await explorer.nodes('Torch Variant').click({ button: 'right' });
  await window.getByRole('menuitem', { name: 'Add child' }).click();
  await editor.save();
  await expect
    .poll(async () =>
      (await editor.readProject()).templates.find(
        (t) => t.name === 'Torch Variant',
      ),
    )
    .toEqual({
      id: expect.any(String),
      name: 'Torch Variant',
      templateId: 'torch',
      overrides: {
        '': { addedChildren: [expect.objectContaining({ name: 'Template' })] },
      },
    });
});

test('Base template opens the immediate parent at each level of a variant chain', async ({
  editor,
}) => {
  const { explorer, inspector, window } = editor;
  await explorer.openTab('Templates');
  await explorer.nodes('Lit house').click({ button: 'right' });
  await window.getByRole('menuitem', { name: 'Create variant' }).click();
  await explorer.select('Lit house Variant');

  const { root } = inspector;
  const base = root.getByRole('textbox', {
    name: 'Base template',
    exact: true,
  });
  await expect(base).toHaveValue('Lit house');
  await root
    .getByRole('button', { name: 'Open template Lit house' })
    .press('Enter');
  await expect(explorer.selectedNodes()).toHaveText('Lit house');
  await expect(base).toHaveValue('House');
  await root.getByRole('button', { name: 'Open template House' }).click();
  await expect(explorer.selectedNodes()).toHaveText('House');
  await expect(base).toHaveCount(0);
});

test('template menu follows keyboard focus and preserves multiple selection', async ({
  editor,
}) => {
  const { explorer, window } = editor;
  await explorer.openTab('Templates');
  await explorer.select('Torch');
  const tree = window.getByRole('tree');
  await tree.focus();
  await tree.press('Shift+F10');
  await expect(
    window.getByRole('menuitem', { name: 'Create variant' }),
  ).toBeVisible();
  await window.keyboard.press('Escape');
  await expect(window.getByRole('menu')).toHaveCount(0);
  await expect(tree).toBeFocused();
  await explorer.select('Marker', { add: true });
  await explorer.nodes('Torch').click({ button: 'right' });
  await expect(explorer.selectedNodes()).toHaveCount(2);
  await expect(window.getByRole('menuitem', { name: 'Copy' })).toBeVisible();
  await expect(
    window.getByRole('menuitem', { name: 'Create variant' }),
  ).toHaveCount(0);
  await window.keyboard.press('Escape');
  await explorer.addTemplate();
  await expect(explorer.nodes('Template')).toBeVisible();
});

test('author a variant, nest a root template, place it on the canvas and reopen', async ({
  editor,
}) => {
  const { explorer, canvas, window } = editor;
  const errors = editor.collectErrors();
  await explorer.openTab('Templates');
  await explorer.nodes('Marker').click({ button: 'right' });
  await window.getByRole('menuitem', { name: 'Create variant' }).click();
  await explorer.dragInto(
    explorer.nodes('Torch'),
    explorer.nodes('Marker Variant'),
  );
  await editor.save();
  const readVariant = async (): Promise<ActorDefinition | undefined> =>
    (await editor.readProject()).templates.find(
      (t) => t.name === 'Marker Variant',
    );
  await expect.poll(readVariant).toMatchObject({
    templateId: 'marker',
    overrides: {
      '': {
        addedChildren: [{ name: 'Torch', templateId: 'torch', overrides: {} }],
      },
    },
  });
  const variant = await readVariant();
  await explorer.dragInto(
    explorer.nodes('Marker Variant'),
    explorer.nodes('Torch').first(),
  );
  await editor.save();
  await expect
    .poll(async () =>
      (await editor.readProject()).templates
        .find((t) => t.id === 'torch')
        ?.children?.map((c) => c.name),
    )
    .toEqual(['Burner', 'Smoke']);
  await explorer.openTab('Scenes');
  await explorer.open('Empty scene');
  await canvas.selectTool('template');
  await canvas.chooseTemplate('Marker Variant');
  await canvas.click();
  await expect(explorer.nodes('Empty scene')).toHaveAttribute(
    'aria-expanded',
    /true|false/,
  );
  await editor.save();
  const readPlacement = async (): Promise<ActorDefinition | undefined> =>
    (await editor.readProject()).scenes.find((s) => s.id === 'empty')
      ?.actors[0];
  await expect.poll(readPlacement).toEqual({
    id: expect.any(String),
    name: 'Marker Variant',
    templateId: variant!.id,
    overrides: {
      '': {
        components: {
          Transform: {
            offset: { x: expect.any(Number), y: expect.any(Number) },
          },
        },
      },
    },
  });
  await editor.waitForCacheSave();
  await window.reload();
  await explorer.selectBranch([
    'Empty scene',
    'Marker Variant',
    'Torch',
    'Burner',
    'Flame',
  ]);
  await expect(editor.inspector.header('Sprite')).toBeVisible();
  await canvas.selectTool('template');
  await canvas.chooseTemplate('Marker');
  await window.getByRole('checkbox', { name: 'Nesting' }).check();
  await canvas.click();
  await expect(explorer.nodes('Flame')).toHaveAttribute(
    'aria-expanded',
    /true|false/,
  );
  await editor.save();
  const torchId = variant!.overrides!['']!.addedChildren![0].id;
  await expect.poll(readPlacement).toMatchObject({
    overrides: {
      [torchId + '/n-fire']: { addedChildren: [{ templateId: 'marker' }] },
    },
  });
  await editor.undo();
  await editor.save();
  await expect
    .poll(async () => (await readPlacement())?.overrides?.[torchId + '/n-fire'])
    .toBeUndefined();
  expect(errors).toEqual([]);
});

test('canvas and Explorer inspect the same inherited child of a variant', async ({
  editor,
}) => {
  const { explorer, inspector } = editor;
  await explorer.openTab('Templates');
  await explorer.expand('Torch');
  await explorer.select('Burner');
  const name = editor.window.getByRole('textbox', { name: 'Name' });
  await name.fill('Renamed burner');
  await name.blur();

  await explorer.openTab('Scenes');
  await selectBeacon(editor);
  await expect(explorer.nodes('Renamed burner').first()).toBeVisible();
  await editor.undo();
  await expect(explorer.nodes('Burner').first()).toBeVisible();
  await expect(explorer.selectedNodes()).toHaveText('Beacon');
  await explorer.select('Village');
  await explorer.select('Beacon');
  await expect(inspector.header('Shape')).toBeVisible();
  const keyboard = await inspector.expand('Keyboard Control');
  await expect(keyboard.getByText('KeyE → Light')).toBeVisible();
  await expect
    .poll(async () => (await editor.readCache())['inspectedEntity.v2'])
    .toEqual({
      kind: 'actor',
      ref: {
        context: { kind: 'scene', id: 'village' },
        id: 'house-2/n-side-torch/n-smoke',
      },
    });
  await explorer.select('Observer');
  const target = await inspector.expand('Target');
  await inspector.pick(target.getByRole('combobox'), 'Beacon');
  await editor.save();
  await expect
    .poll(
      async () =>
        (await editor.readProject()).scenes[0].actors.find(
          (actor) => actor.id === 'observer',
        )?.components?.[0].config.targetId,
    )
    .toBe('house-2/n-side-torch/n-smoke');
});

test('template tool shows the preview on hover and clears it on leave', async ({
  editor,
}) => {
  const { canvas, explorer } = editor;
  await explorer.open('Empty scene');
  await canvas.selectTool('template');
  await canvas.chooseTemplate('Marker');
  await explorer.nodes('Empty scene').hover();
  const before = await canvas.sampleCenter();
  await canvas.root.hover();
  await expect
    .poll(async () => before.equals(await canvas.sampleCenter()))
    .toBe(false);
  await explorer.nodes('Empty scene').hover();
  await expect
    .poll(async () => before.equals(await canvas.sampleCenter()))
    .toBe(true);
});
