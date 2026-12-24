import type { ComponentConstructor, Scene } from 'dacha';

import { expect, test } from '../fixtures';
import { templateProject } from '../fixtures/template-project';
import type { Editor } from '../pages/editor';

const game = structuredClone(templateProject);
const [first, second, observer] = game.scenes[0].actors;
const smoke = 'n-side-torch/n-smoke';
const targetId = 'house-2/' + smoke;
const burner = 'n-side-torch/n-burner';

game.templates.push({
  id: 'night',
  name: 'Night house',
  templateId: 'lit-house',
  overrides: { [smoke]: { components: { Transform: { rotation: 45 } } } },
});
first.templateId = 'night';
second.templateId = 'night';
second.overrides![smoke]!.components!.Transform.rotation = 90;
second.overrides![burner] = { removed: true, name: 'Spare' };
second.overrides!['n-side-torch/n-fire'] = { removed: true };

// Keep the marker at the canvas center, but let its name come from Torch.
delete second.overrides![smoke]!.name;
first.overrides![smoke] = { name: 'Beacon' };
observer.components![0].config.targetId = targetId;

// The variant removes the main torch's Smoke. Its saved additions must survive.
const hidden = {
  addedChildren: [
    { id: 'hidden', name: 'Hidden', templateId: 'marker', overrides: {} },
  ],
};
first.overrides!['n-torch/n-smoke'] = hidden;

test.use({ game });

interface RuntimeState {
  id: string;
  name: string;
  parent?: string;
  rotation: number;
  marker: boolean;
  sibling: { name: string; rotation: number; marker: boolean };
  burner?: string;
  flame: boolean;
  hidden: boolean;
}

const readRuntime = async (editor: Editor): Promise<RuntimeState> => {
  return editor.window.evaluate(async () => {
    const { Dacha, extension } = window;
    if (!extension) {
      throw new Error('Expected the project extension to be loaded');
    }

    const components = extension.default.modules
      .flatMap((module) => Object.values(module))
      .filter(
        (value): value is ComponentConstructor =>
          Dacha.getSchema(value)?.kind === 'component',
      );
    let scene!: Scene;

    class Probe extends Dacha.WorldSystem {
      static systemName = 'Probe';

      onSceneEnter(current: Scene): void {
        scene = current;
      }
    }

    const saved = window.electron.getGameDefinition();
    saved.systems.push({ name: Probe.systemName, options: {} });
    const engine = new Dacha.Engine({
      game: saved,
      systems: [Probe],
      components: [
        Dacha.KeyboardControl,
        Dacha.Shape,
        Dacha.AudioSource,
        Dacha.Sprite,
        ...components,
      ],
      assets: [],
    });

    await engine.play();
    try {
      const observer = scene.findChildById('observer')!;
      const target = observer.getComponent(
        'Target',
      ) as import('dacha').Component & { targetId: string };
      const actor = scene.findChildById(target.targetId)!;
      const sibling = scene.findChildById('house-1/n-side-torch/n-smoke')!;
      return {
        id: actor.id,
        parent: actor.parent?.id,
        name: actor.name,
        rotation: actor.getComponent(Dacha.Transform).local.rotationDeg,
        marker: !!actor.getComponent(Dacha.Shape),
        sibling: {
          name: sibling.name,
          rotation: sibling.getComponent(Dacha.Transform).local.rotationDeg,
          marker: !!sibling.getComponent(Dacha.Shape),
        },
        burner: scene.findChildById('house-2/n-side-torch/n-burner')?.name,
        flame: !!scene.findChildById('house-2/n-side-torch/n-fire'),
        hidden: !!scene.findChildById('hidden'),
      };
    } finally {
      engine.stop();
    }
  });
};

test('variant edits, Revert and Restore agree with a fresh engine across history and reload', async ({
  editor,
}) => {
  const { explorer, inspector, canvas, window } = editor;
  const errors = editor.collectErrors();
  await explorer.open('Village');
  await canvas.selectTool('pointer');
  await editor.save();
  await expect
    .poll(async () => (await editor.readProject()).globalOptions.length)
    .toBeGreaterThan(0);
  const original = await editor.readProject();
  expect(original.scenes[0].actors[1].overrides![smoke]!.components).toEqual({
    Transform: { offset: { x: -200, y: 0 }, rotation: 90 },
  });
  expect(original.scenes[0].actors[0].overrides!['n-torch/n-smoke']).toEqual(
    hidden,
  );

  const input = inspector.root.getByRole('textbox', { name: 'Name' });
  await canvas.click();
  const transform = await inspector.expand('Transform');

  const check = async (
    expected: typeof game,
    name: string,
    rotation: number,
    restored = false,
  ): Promise<void> => {
    await explorer.select('Village');
    await canvas.click();
    await expect(explorer.selectedNodes()).toHaveText(name);
    await expect(input).toHaveValue(name);
    await expect(explorer.nodes('Spare')).toHaveCount(restored ? 1 : 0);
    await expect(explorer.nodes('Side torch')).toHaveAccessibleName(
      restored
        ? 'Linked to a template Side torch'
        : 'Linked to a template with local changes Side torch',
    );

    await expect(
      transform.getByRole('spinbutton', { name: /^Rotation/ }),
    ).toHaveValue(String(rotation));
    await expect(
      transform.getByRole('button', { name: 'Revert Rotation' }),
    ).toHaveCount(rotation === 90 ? 1 : 0);
    await expect
      .poll(async () => (await editor.readCache())['inspectedEntity.v2'])
      .toEqual({
        kind: 'actor',
        ref: { context: { kind: 'scene', id: 'village' }, id: targetId },
      });

    await editor.save();
    await expect.poll(() => editor.readProject()).toEqual(expected);
    expect(await readRuntime(editor)).toEqual({
      id: targetId,
      name,
      parent: 'house-2/n-side-torch',
      rotation,
      marker: true,
      sibling: { name: 'Beacon', rotation: 45, marker: false },
      burner: restored ? 'Spare' : undefined,
      flame: false,
      hidden: false,
    });
  };

  await check(original, 'Smoke', 90);

  const changed = structuredClone(original);
  const torch = changed.templates.find((template) => template.id === 'torch')!;
  torch.children!.find((child) => child.id === 'n-smoke')!.name = 'Mist';

  await explorer.openTab('Templates');
  await explorer.selectBranch(['Torch', 'Smoke']);
  await input.fill('Mist');
  await input.blur();
  await explorer.openTab('Scenes');
  await check(changed, 'Mist', 90);
  await editor.undo();
  await check(original, 'Smoke', 90);
  await editor.redo();
  await check(changed, 'Mist', 90);

  const reverted = structuredClone(changed);
  const patch = reverted.scenes[0].actors[1].overrides![smoke]!;
  delete patch.components!.Transform.rotation;

  const menu = await inspector.openOverrides('Transform');
  await menu.getByRole('menuitem', { name: 'Rotation', exact: true }).click();
  await check(reverted, 'Mist', 45);
  await editor.undo();
  await check(changed, 'Mist', 90);
  await editor.redo();
  await check(reverted, 'Mist', 45);

  const restored = structuredClone(reverted);
  delete restored.scenes[0].actors[1].overrides![burner]!.removed;

  await explorer.nodeTitle('Side torch').click({ button: 'right' });
  await window.getByRole('menuitem', { name: 'Restore child' }).hover();
  await window.getByRole('menuitem', { name: 'Spare' }).click();
  await check(restored, 'Mist', 45, true);
  await editor.undo();
  await check(reverted, 'Mist', 45);
  await editor.redo();
  await check(restored, 'Mist', 45, true);

  await editor.waitForCacheSave();
  await window.reload();
  await explorer.open('Village');
  await canvas.selectTool('pointer');
  await editor.undo();
  await check(restored, 'Mist', 45, true);
  await editor.redo();
  await expect(explorer.nodes('Spare')).toBeVisible();
  expect(errors).toEqual([]);
});
