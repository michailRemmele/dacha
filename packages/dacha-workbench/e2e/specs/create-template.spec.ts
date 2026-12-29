import type {
  Actor,
  BehaviorConstructor,
  ComponentConstructor,
  Scene,
} from 'dacha';
import { test, expect } from '../fixtures';
import { templateProject } from '../fixtures/template-project';

const game = structuredClone(templateProject);
const marker = game.templates.find(({ id }) => id === 'marker')!;
game.scenes[0].actors = [
  {
    id: 'manager',
    name: 'Manager',
    components: [
      { name: 'Transform', config: { offset: { x: 40, y: 0 } } },
      {
        name: 'Behaviors',
        config: {
          list: [
            {
              id: 'sounds',
              name: 'AudioManager',
              options: { sounds: ['click'] },
            },
          ],
        },
      },
    ],
    children: [
      {
        id: 'click',
        name: 'Click',
        components: [
          { name: 'Transform', config: { offset: { x: -40, y: 0 } } },
          { name: 'AudioSource', config: {} },
          ...marker.components!,
        ],
        children: [],
      },
    ],
  },
  {
    id: 'observer',
    name: 'Observer',
    components: [{ name: 'Target', config: { targetId: 'click' } }],
    children: [],
  },
];

test.use({ game });

test('AudioManager references follow template edits through save, reload and spawn', async ({
  editor,
}) => {
  const { explorer, inspector, canvas, window } = editor;
  const errors = editor.collectErrors();
  await explorer.open('Village');
  await explorer.select('Manager');
  await expect.poll(() => canvas.sampleCenter()).toEqual([255, 255, 255, 255]);

  const create = window.getByRole('menuitem', {
    name: 'Create template from actor',
  });
  await explorer.select('Observer', { add: true });
  await explorer.nodes('Manager').click({ button: 'right' });
  await expect(window.getByRole('menuitem', { name: 'Copy' })).toBeVisible();
  await expect(create).toHaveCount(0);
  await window.keyboard.press('Escape');
  await explorer.select('Manager');
  await explorer.nodes('Manager').click({ button: 'right' });
  await create.click();
  await expect(explorer.nodes('Manager')).toHaveAccessibleName(
    'Linked to a template Manager',
  );
  await expect(explorer.selectedNodes()).toHaveText('Manager');
  await expect.poll(() => canvas.sampleCenter()).toEqual([255, 255, 255, 255]);

  await editor.undo();
  await expect(explorer.nodes('Manager')).toHaveAccessibleName(
    'Local actor Manager',
  );
  await editor.redo();
  await expect(
    inspector.root.getByRole('textbox', { name: 'Template', exact: true }),
  ).toHaveValue('Manager');
  await explorer.openTab('Templates');
  await explorer.nodes('Manager').click({ button: 'right' });
  await window.getByRole('menuitem', { name: 'Add child' }).click();
  const name = inspector.root.getByRole('textbox', {
    name: 'Name',
    exact: true,
  });
  await name.fill('Win');
  await name.press('Enter');
  await inspector.addComponent('Audio Source');

  await explorer.select('Manager');
  const panel = await inspector.expand('Behaviors');
  const behavior = panel.getByText('Audio Manager', { exact: true });
  await behavior.click();
  await expect(
    panel.getByTitle('Manager / Click', { exact: true }),
  ).toBeVisible();
  await inspector.choose(panel.getByRole('combobox').nth(1), 'Manager / Win');
  await expect(
    panel.getByTitle('Manager / Win', { exact: true }),
  ).toBeVisible();

  await explorer.openTab('Scenes');
  await explorer.select('Village');
  await canvas.selectTool('template');
  await canvas.chooseTemplate('Manager');
  await canvas.click({ at: [0.75, 0.5] });
  await expect(explorer.nodes('Manager 2')).toBeVisible();
  await editor.save();
  await expect
    .poll(async () => (await editor.readProject()).scenes[0].actors.length)
    .toBe(3);

  await explorer.select('Manager 2');
  await editor.waitForCacheSave();
  await window.reload();
  await expect(explorer.selectedNodes()).toHaveText('Manager 2');
  await behavior.click();
  for (const sound of ['Click', 'Win']) {
    await expect(
      panel.getByTitle('Manager 2 / ' + sound, { exact: true }),
    ).toBeVisible();
  }

  const runtime = await window.evaluate(async () => {
    const { Dacha, extension } = globalThis.window;
    const saved = globalThis.window.electron.getGameDefinition();
    const classes = extension!.default.modules.flatMap((module) =>
      Object.values(module),
    );
    const components = classes.filter(
      (value): value is ComponentConstructor =>
        Dacha.getSchema(value)?.kind === 'component',
    );
    const behaviors = classes.filter(
      (value): value is BehaviorConstructor =>
        Dacha.getSchema(value)?.kind === 'behavior',
    );
    let scene!: Scene;

    class Probe extends Dacha.WorldSystem {
      static systemName = 'Probe';

      onSceneEnter(current: Scene): void {
        scene = current;
      }
    }

    saved.systems.push(
      { name: 'Probe', options: {} },
      { name: 'BehaviorSystem', options: {} },
    );
    const engine = new Dacha.Engine({
      game: saved,
      systems: [Probe, Dacha.BehaviorSystem.with({ behaviors })],
      components: [
        Dacha.Shape,
        Dacha.Behaviors,
        Dacha.AudioSource,
        ...components,
      ],
      assets: [],
    });

    await engine.play();
    try {
      const [first, observer, second] = saved.scenes[0].actors;
      const inspect = (
        actor: Actor,
      ): { id: string; children: string[]; sounds: unknown } => ({
        id: actor.id,
        children: actor.children
          .filter((child) => child.getComponent(Dacha.AudioSource))
          .map((child) => child.id),
        sounds: actor.getComponent(Dacha.Behaviors).list[0].options.sounds,
      });
      const target = scene
        .findChildById(observer.id)!
        .getComponent('Target') as import('dacha').Component & {
        targetId: string;
      };
      return {
        incoming: target.targetId,
        managers: [
          inspect(scene.findChildById(first.id)!),
          inspect(scene.findChildById(second.id)!),
          inspect(scene.templates.spawn(first.templateId!)),
          inspect(scene.templates.spawn(first.templateId!)),
        ],
      };
    } finally {
      engine.stop();
    }
  });

  expect(runtime.incoming).toBe('manager/click');
  expect(new Set(runtime.managers.map(({ id }) => id)).size).toBe(4);
  for (const manager of runtime.managers) {
    expect(manager.children).toHaveLength(2);
    expect(manager.sounds).toEqual(manager.children);
  }
  expect(errors).toEqual([]);
});
