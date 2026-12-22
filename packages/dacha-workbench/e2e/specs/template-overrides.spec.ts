import type { Locator } from '@playwright/test';
import type { ActorDefinition, ActorOverride, GameDefinition } from 'dacha';
import type { Editor } from '../pages/editor';
import { test, expect } from '../fixtures';
import { templateProject } from '../fixtures/template-project';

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

test('template deletion previews dependents, cancels and restores the cascade with one undo', async ({
  editor,
}) => {
  const { explorer, window } = editor;
  const errors = editor.collectErrors();
  await explorer.open('Village');
  await explorer.openTab('Templates');
  await explorer.addTemplate();
  await explorer.select('House');
  await editor.save();
  const original = await editor.readProject();
  await editor.clickMenuItem('Edit', 'Delete');
  const dialog = window.getByRole('dialog');
  await expect(dialog).toContainText(
    'Dependent variants: 1. Scene instances: 2. Nested template instances: 0.',
  );
  await editor.undo();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(explorer.nodes('Template')).toBeVisible();
  await expect(explorer.nodes('House')).toBeVisible();
  await expect(explorer.nodes('Lit house')).toBeVisible();

  await explorer.nodes('Torch').click({ button: 'right' });
  await window.getByRole('menuitem', { name: 'Delete' }).click();
  await expect(dialog).toContainText(
    'Dependent variants: 0. Scene instances: 1. Nested template instances: 2.',
  );
  await dialog.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(explorer.nodes('Torch')).toHaveCount(0);
  await editor.save();
  const torchRefs = async (): Promise<boolean> => {
    const config = await editor.readProject();
    return JSON.stringify([config.scenes, config.templates]).includes(
      '"templateId":"torch"',
    );
  };
  await expect.poll(torchRefs).toBe(false);
  await editor.undo();
  await expect(explorer.nodes('Torch')).toBeVisible();
  await editor.save();
  await expect.poll(() => editor.readProject()).toEqual(original);
  await editor.redo();
  await expect(explorer.nodes('Torch')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('an inherited child can be removed and restored by undo', async ({
  editor,
}) => {
  const { explorer, window } = editor;
  await explorer.open('Village');
  const unselectedCanvas = await editor.canvas.root.screenshot();
  await selectBeacon(editor);
  const canvasMatchesBeforeSelection = async (): Promise<boolean> =>
    (await editor.canvas.root.screenshot()).equals(unselectedCanvas);
  await expect.poll(canvasMatchesBeforeSelection).toBe(false);
  await explorer.delete();
  await expect(explorer.nodes('Beacon')).toHaveCount(0);
  await expect(explorer.selectedNodes()).toHaveCount(0);
  await expect(editor.inspector.header('Shape')).toHaveCount(0);
  await expect
    .poll(async () => (await editor.readCache())['entitySelection.v2'])
    .toEqual([]);
  await expect
    .poll(async () => (await editor.readCache())['inspectedEntity.v2'])
    .toBeUndefined();
  await editor.save();
  await expect
    .poll(
      async () =>
        (await editor.readProject()).scenes[0].actors.find(
          (actor) => actor.id === 'house-2',
        )?.overrides?.['n-side-torch/n-smoke']?.removed,
    )
    .toBe(true);
  await editor.undo();
  await expect(
    window.getByText('Beacon', { exact: true }).first(),
  ).toBeVisible();
  await expect.poll(canvasMatchesBeforeSelection).toBe(true);
});

test('paste into an inherited child writes a local addition and supports undo', async ({
  editor,
}) => {
  const { explorer } = editor;
  await explorer.open('Village');
  await explorer.select('Observer');
  await explorer.copy();
  await selectBeacon(editor);
  await explorer.paste();
  await editor.save();
  const added = async (): Promise<ActorDefinition[] | undefined> =>
    (await editor.readProject()).scenes[0].actors.find(
      (actor) => actor.id === 'house-2',
    )?.overrides?.['n-side-torch/n-smoke']?.addedChildren;
  await expect.poll(added).toEqual([
    expect.objectContaining({
      name: 'Observer',
      id: expect.not.stringMatching(/^observer$/),
    }),
  ]);
  await editor.undo();
  await editor.save();
  await expect.poll(added).toBeUndefined();
});

test('pasting on the Templates background creates another root', async ({
  editor,
}) => {
  const { explorer } = editor;
  await explorer.openTab('Templates');
  await explorer.select('Marker');
  await explorer.copy();
  await explorer.pasteOnBackground();
  await expect(explorer.nodes('Marker 2')).toBeVisible();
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

test.describe('template-scoped IDs', () => {
  const project = structuredClone(templateProject);
  const torch = project.templates.find((t) => t.id === 'torch')!;
  torch.children![0].id = 'torch';
  test.use({ game: project });
  test('rename the child that shares its root ID and edit a nested instance', async ({
    editor,
  }) => {
    const { explorer, window } = editor;
    await explorer.openTab('Templates');
    await explorer.selectBranch(['Torch', 'Burner']);
    const name = window.getByRole('textbox', { name: 'Name' });
    await name.fill('Renamed child');
    await name.blur();
    await editor.save();
    await expect
      .poll(async () =>
        (await editor.readProject()).templates.find((t) => t.id === 'torch'),
      )
      .toMatchObject({
        name: 'Torch',
        children: expect.arrayContaining([
          expect.objectContaining({ id: 'torch', name: 'Renamed child' }),
        ]),
      });
    await explorer.collapse('Torch');
    await explorer.selectBranch([
      'House',
      'Stand',
      'Main torch',
      'Renamed child',
    ]);
    await name.fill('Only in house');
    await name.blur();
    await editor.save();
    await expect
      .poll(
        async () =>
          (await editor.readProject()).templates.find((t) => t.id === 'house')
            ?.children?.[0].children?.[0].overrides?.torch?.name,
      )
      .toBe('Only in house');
  });
});

async function selectBeacon({ explorer, canvas }: Editor): Promise<void> {
  await explorer.open('Village');
  await canvas.selectTool('pointer');
  await canvas.click();
  await expect(explorer.selectedNodes()).toHaveText('Beacon');
}

// Compare the entire project at each history step for edits inside the second house.
async function checkFieldOverride(
  editor: Editor,
  target: string,
  components: Record<string, Record<string, unknown>>,
  edit: () => Promise<void>,
  checkUndone: () => Promise<void>,
): Promise<void> {
  const saved = (): Promise<GameDefinition> => editor.readProject();
  // Persist the defaults Workbench adds when opening the fixture.
  await editor.save();
  await expect
    .poll(async () => (await saved()).globalOptions.length)
    .toBeGreaterThan(0);
  const original = await saved();
  const expected = structuredClone(original);
  const house = expected.scenes[0].actors.find(
    (actor) => actor.id === 'house-2',
  );
  if (!house?.overrides) {
    throw new Error('Expected second house instance');
  }
  const entry = house.overrides[target];
  house.overrides[target] = {
    ...entry,
    components: { ...entry?.components, ...components },
  };

  await edit();
  await editor.save();
  await expect.poll(saved).toEqual(expected);
  const edited = await saved();
  await editor.undo();
  await checkUndone();
  await editor.save();
  await expect.poll(saved).toEqual(original);
  await editor.redo();
  await editor.save();
  await expect.poll(saved).toEqual(edited);
  await editor.waitForCacheSave();
  await editor.window.reload();
}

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

test('editing an inherited keyboard binding saves one local field and supports undo', async ({
  editor,
}) => {
  const { explorer, inspector } = editor;
  await selectBeacon(editor);
  const keyboard = await inspector.expand('Keyboard Control');
  const added = keyboard.getByText('Event Bind 2', { exact: true });
  await checkFieldOverride(
    editor,
    'n-side-torch/n-smoke',
    {
      KeyboardControl: {
        inputEventBindings: [
          { id: 'key', key: 'KeyE', eventType: 'Light', attrs: [] },
          {
            id: expect.any(String),
            key: '',
            pressed: true,
            keepEmit: false,
            eventType: '',
            attrs: [],
          },
        ],
      },
    },
    () => keyboard.getByRole('button', { name: 'Add New Bind' }).click(),
    () => expect(added).toHaveCount(0),
  );
  await expect(keyboard.getByText('KeyE → Light')).toBeVisible();
  await expect(added).toBeVisible();

  await keyboard.getByText('KeyE → Light').click();
  await keyboard.getByRole('button', { name: 'Add New Field' }).first().click();
  const value = keyboard.getByRole('textbox', { name: 'Value' });
  await value.fill('torch');
  await value.blur();
  await expect(keyboard.getByRole('button', { name: /^Revert / })).toHaveCount(
    0,
  );

  const menu = await inspector.openOverrides('Keyboard Control');
  await menu.getByRole('menuitem', { name: 'Input Event Bindings' }).click();
  await expect(added).toHaveCount(0);
  await expect(value).toHaveCount(0);
  await editor.undo();
  await expect(added).toBeVisible();
  await expect(value).toHaveValue('torch');

  await explorer.select('First house');
  await explorer.collapse('Second house');
  await expect(explorer.nodes('Beacon')).toHaveCount(0);
  await explorer.selectBranch([
    'First house',
    'Stand',
    'Main torch',
    'Burner',
    'Variant flame',
    'Side torch',
    'Smoke',
  ]);
  await expect(keyboard.getByText('KeyE → Light')).toBeVisible();
  await expect(added).toHaveCount(0);
});

test('editing Sprite opacity on a nested flame only overrides that instance field', async ({
  editor,
}) => {
  const { explorer, inspector } = editor;
  await selectBeacon(editor);
  await explorer.select('Variant flame');
  const sprite = await inspector.expand('Sprite');
  await sprite.getByText('Appearance', { exact: true }).click();
  const opacity = sprite.getByRole('spinbutton', { name: /^Opacity/ });
  await expect(opacity).toHaveValue('0.65');

  await checkFieldOverride(
    editor,
    'n-torch/n-fire',
    { Sprite: { opacity: 0.25 } },
    async () => {
      await opacity.fill('0.25');
      await opacity.blur();
    },
    () => expect(opacity).toHaveValue('0.65'),
  );
  await expect(explorer.selectedNodes()).toHaveText('Variant flame');
  const appearance = sprite.getByRole('button', { name: 'Appearance' });
  if ((await appearance.getAttribute('aria-expanded')) === 'false') {
    await appearance.click();
  }
  await expect(opacity).toHaveValue('0.25');
});

test.describe('inherited asset reference', () => {
  const project = structuredClone(templateProject);
  project.assets.push({
    id: 'human',
    kind: 'texture',
    name: 'Human',
    data: { src: 'assets/units/human.png' },
  });
  const variant = project.templates.find((actor) => actor.id === 'lit-house');
  const sprite = variant?.overrides?.['n-torch/n-fire']?.components?.Sprite;
  if (!sprite) {
    throw new Error('Expected the variant flame');
  }
  sprite.texture = 'human';
  test.use({ game: project });

  test('clearing an inherited texture saves an empty override', async ({
    editor,
  }) => {
    await selectBeacon(editor);
    await editor.explorer.select('Variant flame');
    const panel = await editor.inspector.expand('Sprite');
    const picker = panel.locator('.ant-select').first();
    await expect(picker).toContainText('Human');

    await checkFieldOverride(
      editor,
      'n-torch/n-fire',
      { Sprite: { texture: '' } },
      async () => {
        await editor.inspector.choose(picker, '[none]');
        await picker.getByRole('combobox').blur();
      },
      () => expect(picker).toContainText('Human'),
    );
    await expect(picker).toContainText('[none]');
  });
});

test.describe('cut between scenes with overlapping actor IDs', () => {
  const project = structuredClone(templateProject);
  project.scenes.push({
    id: 'occupied',
    name: 'Occupied',
    actors: [
      { id: 'observer', name: 'Existing', children: [], components: [] },
    ],
  });
  test.use({ game: project });

  test('a rejected paste keeps the cut actor for another scene', async ({
    editor,
  }) => {
    const { explorer, window } = editor;
    await explorer.selectBranch(['Village', 'Observer']);
    await explorer.cut();

    await explorer.select('Occupied');
    await explorer.nodes('Occupied').click({ button: 'right' });
    await expect(
      window.getByRole('menuitem', { name: 'Paste' }),
    ).toBeDisabled();
    await window.keyboard.press('Escape');
    await editor.clickMenuItem('Edit', 'Paste');

    await explorer.select('Empty scene');
    await explorer.paste();
    await editor.save();
    await expect
      .poll(async () => {
        const { scenes } = await editor.readProject();
        return scenes.find((scene) => scene.id === 'empty')?.actors;
      })
      .toEqual([expect.objectContaining({ id: 'observer' })]);

    const entity = {
      kind: 'actor',
      ref: { context: { kind: 'scene', id: 'empty' }, id: 'observer' },
    };
    await expect
      .poll(async () => (await editor.readCache())['inspectedEntity.v2'])
      .toEqual(entity);
    await expect
      .poll(async () => (await editor.readCache())['entitySelection.v2'])
      .toEqual([entity]);
    await expect(explorer.selectedNodes()).toHaveText('Observer');

    await editor.undo();
    await expect(explorer.selectedNodes()).toHaveCount(0);
    await expect
      .poll(async () => (await editor.readCache())['inspectedEntity.v2'])
      .toBeUndefined();

    await editor.redo();
    await expect(explorer.selectedNodes()).toHaveCount(0);
  });
});

test('drop keeps the same actor selected across reparenting, undo and reload', async ({
  editor,
}) => {
  const { explorer } = editor;
  await explorer.selectBranch(['Village', 'Observer']);
  await explorer.dragInto(
    explorer.nodes('Observer'),
    explorer.nodes('First house'),
  );

  const selected = {
    kind: 'actor',
    ref: { context: { kind: 'scene', id: 'village' }, id: 'observer' },
  };

  const expectSelectedActor = async (): Promise<void> => {
    await expect(explorer.selectedNodes()).toHaveText('Observer');
    await expect
      .poll(async () => (await editor.readCache())['inspectedEntity.v2'])
      .toEqual(selected);
    await expect(editor.inspector.header('Target')).toBeVisible();
  };

  await editor.save();
  await expect
    .poll(async () =>
      (await editor.readProject()).scenes[0].actors[0].overrides?.[
        ''
      ]?.addedChildren?.map((item) => item.id),
    )
    .toContain('observer');
  await expectSelectedActor();

  await editor.undo();
  await expectSelectedActor();
  await editor.redo();
  await expectSelectedActor();

  await editor.save();
  await editor.window.reload();
  await expectSelectedActor();
});
