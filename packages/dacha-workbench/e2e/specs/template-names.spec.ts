import { test, expect } from '../fixtures';
import { templateProject } from '../fixtures/template-project';
import { selectBeacon } from '../fixtures/select-beacon';

test.use({ game: templateProject });

test('reverting a name in Inspector preserves other changes across reload', async ({
  editor,
}) => {
  const { explorer, window, inspector } = editor;
  const revert = inspector.root.getByRole('button', { name: 'Revert Name' });
  const name = inspector.root.getByRole('textbox', { name: 'Name' });
  await selectBeacon(editor);
  await editor.save();
  await expect
    .poll(async () => (await editor.readProject()).globalOptions.length)
    .toBeGreaterThan(0);
  const expected = await editor.readProject();
  delete expected.scenes[0].actors[1].overrides!['n-side-torch/n-smoke']!.name;

  await explorer.nodes('Beacon').click({ button: 'right' });
  await expect(window.getByRole('menuitem', { name: 'Delete' })).toBeVisible();
  await expect(
    window.getByRole('menuitem', { name: 'Revert name' }),
  ).toHaveCount(0);
  await window.keyboard.press('Escape');

  await name.hover();
  await revert.click();
  await expect(name).toHaveValue('Smoke');
  await expect(explorer.selectedNodes()).toHaveText('Smoke');
  await expect(explorer.nodes('Smoke')).toHaveAccessibleName(
    'Linked to a template with local changes Smoke',
  );
  await expect(revert).toHaveCount(0);
  await editor.undo();
  await expect(name).toHaveValue('Beacon');
  await editor.redo();
  await expect(name).toHaveValue('Smoke');

  await editor.save();
  await expect.poll(() => editor.readProject()).toEqual(expected);
  await editor.waitForCacheSave();
  await window.reload();
  await expect(explorer.selectedNodes()).toHaveText('Smoke');
  await expect(explorer.nodes('Smoke')).toHaveAccessibleName(
    'Linked to a template with local changes Smoke',
  );
});

test('Inspector reverts the last local name to the current template value', async ({
  editor,
}) => {
  const { explorer, inspector, window } = editor;
  await explorer.openTab('Templates');
  await explorer.selectBranch(['House', 'Stand', 'Main torch', 'Smoke']);
  const name = inspector.root.getByRole('textbox', { name: 'Name' });
  const revert = inspector.root.getByRole('button', { name: 'Revert Name' });
  await name.fill('Local smoke');
  await name.blur();
  await expect(explorer.nodes('Local smoke')).toHaveAccessibleName(
    'Linked to a template with local changes Local smoke',
  );
  await explorer.selectBranch(['Torch', 'Smoke']);
  await expect(revert).toHaveCount(0);
  await name.fill('Mist');
  await name.blur();
  await explorer.collapse('Torch');

  await explorer.select('Local smoke');
  await name.focus();
  await window.keyboard.press('Tab');
  await expect(revert).toBeFocused();
  await revert.press('Enter');
  await expect(name).toHaveValue('Mist');
  await expect(revert).toHaveCount(0);
  await expect(explorer.nodes('Mist')).toHaveAccessibleName(
    'Linked to a template Mist',
  );
  await editor.undo();
  await expect(name).toHaveValue('Local smoke');
  await expect(revert).toBeAttached();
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
