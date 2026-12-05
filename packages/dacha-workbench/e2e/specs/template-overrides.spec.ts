import { test, expect } from '../fixtures';
import { templateProject } from '../fixtures/template-project';

test.use({ projectConfig: templateProject });

test('canvas and Explorer inspect the same inherited child of a variant', async ({
  editor,
}) => {
  const { explorer, inspector, canvas } = editor;
  await explorer.openTab('Templates');
  await explorer.expand('Torch');
  await explorer.select('Burner');
  const name = editor.window.getByRole('textbox', { name: 'Name' });
  await name.fill('Renamed burner');
  await name.blur();

  await explorer.openTab('Scenes');
  await explorer.open('Village');
  await canvas.selectTool('pointer');
  await canvas.click();
  await expect(explorer.selectedNodes()).toHaveText('Beacon');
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
    .poll(async () => (await editor.readCache()).inspectedEntity)
    .toEqual(expect.arrayContaining(['id:house-2/n-side-torch/n-smoke']));
  await explorer.select('Observer');
  const target = await inspector.expand('Target');
  await inspector.pick(target.getByRole('combobox'), 'Beacon');
  await editor.clickMenuItem('File', 'Save');
  await expect
    .poll(() =>
      editor.window.evaluate(
        () =>
          window.electron
            .getProjectConfig()
            .scenes[0].actors.find((actor) => actor.id === 'observer')
            ?.components?.[0].config.targetId,
      ),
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
