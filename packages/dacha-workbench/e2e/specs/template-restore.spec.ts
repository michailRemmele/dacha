import { test, expect } from '../fixtures';
import type { Editor } from '../pages/editor';
import { templateProject } from '../fixtures/template-project';
import { selectBeacon } from '../fixtures/select-beacon';

test.use({ game: templateProject });

test('restore expands a collapsed inherited parent and keeps the selected parent across reload', async ({
  editor,
}) => {
  const { explorer, window } = editor;
  const isBeaconRemoved = async (): Promise<boolean | undefined> =>
    (await editor.readProject()).scenes[0].actors[1].overrides?.[
      'n-side-torch/n-smoke'
    ]?.removed;

  await selectBeacon(editor);
  await explorer.delete();
  await expect(explorer.nodes('Beacon')).toHaveCount(0);
  await editor.save();
  await expect.poll(isBeaconRemoved).toBe(true);

  const parent = explorer.nodes('Side torch');
  await expect(parent).toHaveAccessibleName(
    'Linked to a template with local changes Side torch',
  );
  await explorer.collapse('Side torch');
  await explorer.nodeTitle('Side torch').click({ button: 'right' });
  await window.getByRole('menuitem', { name: 'Restore child' }).hover();
  await window.getByRole('menuitem', { name: 'Beacon' }).click();

  await expect(explorer.selectedNodes()).toHaveText('Side torch');
  await expect(explorer.nodes('Beacon')).toBeVisible();
  await expect(parent).toHaveAccessibleName('Linked to a template Side torch');

  await editor.save();
  await expect.poll(isBeaconRemoved).toBeUndefined();
  await editor.waitForCacheSave();
  await window.reload();
  await expect(explorer.selectedNodes()).toHaveText('Side torch');
  await explorer.select('Beacon');
  await expect(editor.inspector.header('Shape')).toBeVisible();
});

test.describe('variant with all children hidden', () => {
  const game = structuredClone(templateProject);
  const variant = game.templates.find(({ id }) => id === 'lit-house')!;
  variant.overrides!['n-stand'] = { removed: true };
  test.use({ game });

  test('restore is hidden for a group and targets a right-click outside it', async ({
    editor,
  }) => {
    const { explorer, window } = editor;
    await explorer.openTab('Templates');
    await explorer.select('Lit house');
    await explorer.select('Marker', { add: true });
    const restore = window.getByRole('menuitem', { name: 'Restore child' });
    await explorer.nodes('Lit house').click({ button: 'right' });
    await expect(
      window.getByRole('menuitem', { name: 'Delete' }),
    ).toBeVisible();
    await expect(window.getByRole('menuitem', { name: 'Copy' })).toBeVisible();
    await expect(
      window.getByRole('menuitem', { name: 'Create variant' }),
    ).toHaveCount(0);
    await expect(explorer.selectedNodes()).toHaveCount(2);
    await expect(restore).toHaveCount(0);
    await window.keyboard.press('Escape');
    await expect(window.getByRole('menu')).toHaveCount(0);
    await expect(window.getByRole('tree')).toBeFocused();

    await explorer.select('Marker');
    await explorer.select('Torch', { add: true });
    await explorer.nodes('Lit house').click({ button: 'right' });
    await expect(explorer.selectedNodes()).toHaveText('Lit house');
    await restore.hover();
    await expect(window.getByRole('menuitem', { name: 'Stand' })).toBeVisible();
    await window.keyboard.press('Escape');
    await expect(window.getByRole('tree')).toBeFocused();
    await expect(explorer.nodes('Stand')).toHaveCount(0);
  });

  test('keyboard restore on a leaf returns focus to the tree', async ({
    editor,
  }) => {
    const { explorer, window } = editor;
    await explorer.openTab('Templates');
    await explorer.select('Lit house');
    const tree = window.getByRole('tree');
    const restore = window.getByRole('menuitem', { name: 'Restore child' });
    const stand = window.getByRole('menuitem', { name: 'Stand' });

    await tree.press('Shift+F10');
    await expect(
      window.getByRole('menuitem', { name: 'Add child' }),
    ).toBeFocused();
    await window.keyboard.press('ArrowDown');
    await expect(
      window.getByRole('menuitem', { name: 'Create variant' }),
    ).toBeFocused();
    await window.keyboard.press('ArrowDown');
    await expect(restore).toBeFocused();
    await window.keyboard.press('ArrowRight');
    await expect(stand).toBeFocused();
    await expect(
      window.getByRole('menuitem', { name: 'Restore all' }),
    ).toHaveCount(0);
    await window.keyboard.press('ArrowLeft');
    await expect(restore).toBeFocused();
    await window.keyboard.press('ArrowRight');
    await expect(stand).toBeFocused();
    await window.keyboard.press('Enter');

    await expect(tree).toBeFocused();
    await expect(explorer.selectedNodes()).toHaveText('Lit house');
    await expect(explorer.nodes('Stand')).toBeVisible();
    await explorer.nodes('Lit house').click({ button: 'right' });
    await expect(
      window.getByRole('menuitem', { name: 'Create variant' }),
    ).toBeVisible();
    await expect(restore).toHaveCount(0);
  });
});

test.describe('two hidden children with the same name', () => {
  const game = structuredClone(templateProject);
  const overrides = game.scenes[0].actors[1].overrides!;
  overrides['n-side-torch/n-smoke']!.removed = true;
  overrides['n-side-torch/n-burner'] = { name: 'Beacon', removed: true };
  test.use({ game });

  const openRestoreMenu = async ({
    explorer,
    window,
  }: Editor): Promise<void> => {
    await explorer.selectBranch([
      'Village',
      'Second house',
      'Stand',
      'Main torch',
      'Burner',
      'Variant flame',
      'Side torch',
    ]);
    await explorer.nodeTitle('Side torch').click({ button: 'right' });
    await window.getByRole('menuitem', { name: 'Restore child' }).hover();
  };

  test('Restore all restores only this parent’s children in a single undo step', async ({
    editor,
  }) => {
    const { explorer, window } = editor;
    await openRestoreMenu(editor);
    await window.getByRole('menuitem', { name: 'Restore all' }).click();
    await expect(explorer.selectedNodes()).toHaveText('Side torch');
    await expect(explorer.nodes('Beacon')).toHaveCount(2);
    await expect(window.getByRole('tree')).toBeFocused();

    await editor.undo();
    await expect(explorer.nodes('Beacon')).toHaveCount(0);
    await editor.redo();
    await expect(explorer.nodes('Beacon')).toHaveCount(2);
  });

  test('duplicate names follow base order and identify the chosen child only in the menu', async ({
    editor,
  }) => {
    const { explorer, window } = editor;
    await openRestoreMenu(editor);
    const entries = window.getByRole('menuitem', { name: /^Beacon/ });
    await expect(entries).toHaveText([
      'Beacon (house-2/n-side-torch/n-burner)',
      'Beacon (house-2/n-side-torch/n-smoke)',
    ]);
    await entries.last().click();
    await explorer.select('Beacon');
    await expect(editor.inspector.header('Shape')).toBeVisible();
  });
});

test.describe('a hidden addition conflicts with a scene actor', () => {
  const game = structuredClone(templateProject);
  game.scenes[0].actors[0].overrides!['n-stand'] = {
    removed: true,
    addedChildren: [
      { id: 'observer', name: 'Conflict', children: [], components: [] },
    ],
  };
  test.use({ game });

  test('a failed restore reports the error and keeps selection and redo', async ({
    editor,
  }) => {
    const { explorer, window } = editor;
    await explorer.expand('Village');
    await explorer.addActor('Village');
    await editor.undo();
    await expect(explorer.nodes('Actor')).toHaveCount(0);

    await explorer.nodes('First house').click({ button: 'right' });
    await window.getByRole('menuitem', { name: 'Restore child' }).hover();
    await window.getByRole('menuitem', { name: 'Stand' }).click();
    await expect(window.getByText(/Could not restore the child/)).toBeVisible();
    await expect(explorer.selectedNodes()).toHaveText('First house');
    await expect(explorer.nodes('Stand')).toHaveCount(0);
    await editor.redo();
    await expect(explorer.nodes('Actor')).toBeVisible();
  });
});

test('undo while restore is open cannot redirect the action to the remaining sibling', async ({
  editor,
}) => {
  const { explorer, window } = editor;
  await explorer.openTab('Templates');
  await explorer.selectBranch(['House', 'Stand', 'Main torch', 'Smoke']);
  await explorer.delete();
  await explorer.select('Burner');
  await explorer.delete();
  await explorer.nodeTitle('Main torch').click({ button: 'right' });
  await window.getByRole('menuitem', { name: 'Restore child' }).hover();
  const burner = window.getByRole('menuitem', { name: 'Burner' });
  await expect(burner).toBeVisible();

  await editor.undo();
  await expect(explorer.nodes('Burner')).toBeVisible();
  await expect(window.getByRole('menu')).toHaveCount(0);
  await expect(window.getByRole('tree')).toBeFocused();
  await expect(explorer.nodes('Smoke')).toHaveCount(0);
  await editor.redo();
  await expect(explorer.nodes('Burner')).toHaveCount(0);
});
