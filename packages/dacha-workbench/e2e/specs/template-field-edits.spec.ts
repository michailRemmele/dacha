import type { GameDefinition } from 'dacha';
import type { Editor } from '../pages/editor';
import { test, expect } from '../fixtures';
import { templateProject } from '../fixtures/template-project';
import { selectBeacon } from '../fixtures/select-beacon';

test.use({ game: templateProject });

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
