import type { ActorDefinition } from 'dacha';
import { test, expect } from '../fixtures';
import { templateProject } from '../fixtures/template-project';
import { selectBeacon } from '../fixtures/select-beacon';

test.use({ game: templateProject });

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
