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
  await expect(explorer.nodes('Torch')).toHaveCount(2);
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
  const select = await canvas.chooseTemplate('Marker');
  await expect(select).toContainText('Marker');

  const scene = explorer.nodes('Empty scene');
  await scene.hover();
  const background = await canvas.sampleCenter();
  const marker = [255, 255, 255, 255];

  try {
    expect(background).not.toEqual(marker);
    await canvas.surface.hover();
    await expect
      .poll(() => canvas.sampleCenter(), {
        message: 'Marker preview should appear under the cursor',
      })
      .toEqual(marker);

    await scene.hover();
    await expect
      .poll(() => canvas.sampleCenter(), {
        message: 'Leaving the canvas should clear the preview',
      })
      .toEqual(background);
  } catch (error) {
    await test.info().attach('Template preview', {
      body: await editor.window.screenshot(),
      contentType: 'image/png',
    });
    throw error;
  }
});

test('Scenes places instances at the scene root and under an inherited child', async ({
  editor,
}) => {
  const { explorer, inspector, window } = editor;
  const template = inspector.root.getByRole('textbox', {
    name: 'Template',
    exact: true,
  });

  const addInstance = async (parent: string, name: string): Promise<void> => {
    await explorer.nodeTitle(parent).click({ button: 'right' });
    await window
      .getByRole('menuitem', { name: 'Add template instance' })
      .click();
    await window.getByRole('option', { name, exact: true }).click();
    await expect(explorer.selectedNodes()).toHaveText(name);
    await expect(template).toHaveValue(name);
  };

  await addInstance('Empty scene', 'House');
  await explorer.expand('House');
  // A scene can place a variant under an instance of its own base.
  await addInstance('Stand', 'Lit house');

  const readHouse = async (): Promise<ActorDefinition | undefined> =>
    (await editor.readProject()).scenes.find((scene) => scene.id === 'empty')
      ?.actors[0];
  const placement = { components: { Transform: { offset: { x: 0, y: 0 } } } };
  await editor.save();
  await expect.poll(readHouse).toMatchObject({
    templateId: 'house',
    overrides: {
      '': placement,
      'n-stand': {
        addedChildren: [
          { templateId: 'lit-house', overrides: { '': placement } },
        ],
      },
    },
  });
  const placed = await readHouse();

  await editor.undo();
  await expect(explorer.nodes('Lit house')).toHaveCount(0);
  await editor.save();
  await expect
    .poll(async () => (await readHouse())?.overrides)
    .toEqual({
      '': placement,
    });

  await editor.redo();
  await expect(explorer.nodes('Lit house')).toBeVisible();
  await editor.save();
  await expect.poll(readHouse).toEqual(placed);
});

test('the instance picker excludes cycles and nests a linked template under a child', async ({
  editor,
}) => {
  const { explorer, window } = editor;
  const tree = window.getByRole('tree');
  const menu = window.getByRole('menuitem', { name: 'Add template instance' });
  await explorer.openTab('Templates');
  await explorer.selectBranch(['Torch', 'Burner']);
  await tree.press('Shift+F10');
  await expect(
    window.getByRole('menuitem', { name: 'Add child' }),
  ).toBeFocused();
  await window.keyboard.press('ArrowDown');
  await expect(menu).toBeFocused();
  await window.keyboard.press('Enter');
  const search = window.getByRole('combobox', { name: 'Search templates' });
  await expect(search).toBeFocused();
  await expect(menu).toHaveCount(0);

  // House contains Torch, and Lit house is a variant of House.
  const choices = window.getByRole('listbox', { name: 'Search templates' });
  await expect(choices.getByRole('option')).toHaveText(['Marker']);
  await search.fill('house');
  await search.press('Enter');
  await expect(window.getByText('No templates found')).toBeVisible();
  await search.fill('ARk');
  await search.press('Enter');
  await expect(search).toHaveCount(0);
  await expect(tree).toBeFocused();
  await expect(explorer.selectedNodes()).toHaveText('Burner');
  await expect(explorer.nodes('Marker')).toHaveCount(2);

  await editor.save();
  await expect
    .poll(async () =>
      (await editor.readProject()).templates
        .find(({ id }) => id === 'torch')
        ?.children?.[0].children?.at(-1),
    )
    .toMatchObject({ name: 'Marker', templateId: 'marker', overrides: {} });

  // All other templates now depend on Marker.
  await window
    .getByRole('treeitem', { name: 'Local actor Marker' })
    .click({ button: 'right' });
  await expect(
    window.getByRole('menuitem', { name: 'Create variant' }),
  ).toBeVisible();
  await expect(menu).toHaveCount(0);
});

test.describe('A long list of templates', () => {
  const game = structuredClone(templateProject);
  for (let i = 0; i < 50; i++) {
    game.templates.push({
      id: 'enemy-' + i,
      name: i < 2 ? 'Scout' : 'Enemy ' + i,
      components: [],
      children: [],
    });
  }
  test.use({ game });

  test('searching and cancelling keeps the parent and lets the user pick a variant', async ({
    editor,
  }) => {
    const { explorer, window } = editor;
    await explorer.openTab('Templates');
    const command = window.getByRole('menuitem', {
      name: 'Add template instance',
    });
    const search = window.getByRole('combobox', { name: 'Search templates' });
    await explorer.nodes('Marker').click({ button: 'right' });
    await command.click();
    await expect(search).toBeFocused();
    const list = window.getByRole('listbox', { name: 'Search templates' });
    const options = list.getByRole('option');
    await search.press('ArrowUp');
    await expect(options.last()).toBeInViewport();
    await search.fill('scout');
    await expect(options).toHaveText(['Scout (enemy-0)', 'Scout (enemy-1)']);
    await expect(options.first()).toBeInViewport();
    await search.press('ArrowDown');
    await expect(options.last()).toHaveAttribute('aria-selected', 'true');
    await search.press('Escape');
    await expect(window.getByRole('tree')).toBeFocused();
    await expect(explorer.selectedNodes()).toHaveText('Marker');
    await explorer.nodes('Marker').click({ button: 'right' });
    await command.click();
    await expect(search).toHaveValue('');
    await search.fill('lit');
    await options.filter({ hasText: 'Lit house' }).click();
    await expect(window.getByRole('tree')).toBeFocused();
    await expect(explorer.nodes('Lit house')).toHaveCount(2);
    await editor.undo();
    await expect(explorer.nodes('Lit house')).toHaveCount(1);
  });
});
