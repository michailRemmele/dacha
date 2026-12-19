import type { ComponentConstructor, Scene } from 'dacha';

import { expect, test } from '../fixtures';
import { templateProject } from '../fixtures/template-project';
import type { Editor } from '../pages/editor';

const game = structuredClone(templateProject);
const [first, second, observer] = game.scenes[0].actors;
const smoke = 'n-side-torch/n-smoke';
const targetId = 'house-2/' + smoke;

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
  sibling: string;
  hidden: boolean;
}

async function readRuntime(editor: Editor): Promise<RuntimeState> {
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
      return {
        id: actor.id,
        name: actor.name,
        sibling: scene.findChildById('house-1/n-side-torch/n-smoke')!.name,
        hidden: !!scene.findChildById('hidden'),
      };
    } finally {
      engine.stop();
    }
  });
}

test('a base edit agrees with the preview and a fresh engine across history and reload', async ({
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
  expect(original.scenes[0].actors[0].overrides!['n-torch/n-smoke']).toEqual(
    hidden,
  );

  const changed = structuredClone(original);
  const torch = changed.templates.find((template) => template.id === 'torch')!;
  torch.children!.find((child) => child.id === 'n-smoke')!.name = 'Mist';

  async function check(name: string, expected: typeof game): Promise<void> {
    await explorer.select('Village');
    await canvas.click();
    await expect(explorer.selectedNodes()).toHaveText(name);
    await expect(
      inspector.root.getByRole('textbox', { name: 'Name' }),
    ).toHaveValue(name);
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
      sibling: 'Beacon',
      hidden: false,
    });
  }

  await check('Smoke', original);
  await explorer.openTab('Templates');
  await explorer.selectBranch(['Torch', 'Smoke']);
  const input = inspector.root.getByRole('textbox', { name: 'Name' });
  await input.fill('Mist');
  await input.blur();
  await explorer.openTab('Scenes');
  await check('Mist', changed);
  await editor.undo();
  await check('Smoke', original);
  await editor.redo();
  await check('Mist', changed);

  await editor.waitForCacheSave();
  await window.reload();
  await explorer.open('Village');
  await canvas.selectTool('pointer');
  await editor.undo();
  await check('Mist', changed);
  expect(errors).toEqual([]);
});
