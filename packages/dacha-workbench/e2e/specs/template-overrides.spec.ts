import type { Config } from 'dacha';
import type { Editor } from '../pages/editor';
import { test, expect } from '../fixtures';
import { templateProject } from '../fixtures/template-project';

test.use({ projectConfig: templateProject });

async function selectBeacon({ explorer, canvas }: Editor): Promise<void> {
  await explorer.open('Village');
  await canvas.selectTool('pointer');
  await canvas.click();
  await expect(explorer.selectedNodes()).toHaveText('Beacon');
}

// Both widgets edit a descendant of the second house. Compare the entire project at each history step.
async function checkFieldOverride(
  editor: Editor,
  target: string,
  components: Record<string, Record<string, unknown>>,
  edit: () => Promise<void>,
  checkUndone: () => Promise<void>,
): Promise<void> {
  const saved = (): Promise<Config> => editor.readProject();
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
  if (!house?.overrides) throw new Error('Expected second house instance');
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
    .poll(async () => (await editor.readCache()).inspectedEntity)
    .toEqual(expect.arrayContaining(['id:house-2/n-side-torch/n-smoke']));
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
  if ((await appearance.getAttribute('aria-expanded')) === 'false')
    await appearance.click();
  await expect(opacity).toHaveValue('0.25');
});
