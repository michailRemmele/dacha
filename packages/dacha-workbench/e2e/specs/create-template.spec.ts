import type { ComponentConstructor } from 'dacha';
import { test, expect } from '../fixtures';
import { templateProject } from '../fixtures/template-project';

const game = structuredClone(templateProject);
const marker = game.templates.find(({ id }) => id === 'marker')!;
game.scenes[0].actors = [
  {
    id: 'enemy',
    name: 'Enemy',
    components: [
      { name: 'Transform', config: { offset: { x: 40, y: 0 } } },
      { name: 'Target', config: { targetId: 'sword' } },
    ],
    children: [
      {
        id: 'sword',
        name: 'Sword',
        components: [
          { name: 'Transform', config: { offset: { x: -40, y: 0 } } },
          ...marker.components!,
        ],
        children: [],
      },
    ],
  },
  {
    id: 'observer',
    name: 'Observer',
    components: [{ name: 'Target', config: { targetId: 'sword' } }],
    children: [],
  },
];

test.use({ game });

test('create a template in Explorer, save and place another instance', async ({
  editor,
}) => {
  const { explorer, inspector, canvas, window } = editor;
  const errors = editor.collectErrors();
  await explorer.open('Village');
  await explorer.select('Enemy');
  await expect.poll(() => canvas.sampleCenter()).toEqual([255, 255, 255, 255]);

  const create = window.getByRole('menuitem', {
    name: 'Create template from actor',
  });
  await explorer.select('Observer', { add: true });
  await explorer.nodes('Enemy').click({ button: 'right' });
  await expect(window.getByRole('menuitem', { name: 'Copy' })).toBeVisible();
  await expect(create).toHaveCount(0);
  await window.keyboard.press('Escape');
  await explorer.select('Enemy');
  await explorer.nodes('Enemy').click({ button: 'right' });
  await create.click();
  await expect(explorer.nodes('Enemy')).toHaveAccessibleName(
    'Linked to a template with local changes Enemy',
  );
  await expect(explorer.selectedNodes()).toHaveText('Enemy');
  await expect.poll(() => canvas.sampleCenter()).toEqual([255, 255, 255, 255]);

  await editor.undo();
  await expect(explorer.nodes('Enemy')).toHaveAccessibleName(
    'Local actor Enemy',
  );
  await editor.redo();
  await expect(
    inspector.root.getByRole('textbox', { name: 'Template', exact: true }),
  ).toHaveValue('Enemy');
  await editor.save();
  await expect
    .poll(async () => (await editor.readProject()).templates.at(-1)?.name)
    .toBe('Enemy');
  await editor.waitForCacheSave();
  await window.reload();
  await expect(explorer.selectedNodes()).toHaveText('Enemy');

  await explorer.select('Village');
  await canvas.selectTool('template');
  await canvas.chooseTemplate('Enemy');
  await canvas.click({ at: [0.75, 0.5] });
  await expect(explorer.nodes('Enemy 2')).toBeVisible();
  await editor.save();
  await expect
    .poll(async () => (await editor.readProject()).scenes[0].actors.length)
    .toBe(3);

  const runtime = await window.evaluate(() => {
    const { Dacha, extension } = globalThis.window;
    const saved = globalThis.window.electron.getGameDefinition();
    const components = extension!.default.modules
      .flatMap((module) => Object.values(module))
      .filter(
        (value): value is ComponentConstructor =>
          Dacha.getSchema(value)?.kind === 'component',
      );
    const creator = new Dacha.ActorCreator([Dacha.Shape, ...components]);
    const templates = new Dacha.Templates(creator, saved.templates);
    return templates.resolveActors(saved.scenes[0].actors).map((definition) => {
      const actor = creator.create(definition);
      const target = actor.getComponent(
        'Target',
      ) as import('dacha').Component & { targetId: string };
      return {
        id: actor.id,
        sword: actor.children[0]?.id,
        target: target.targetId,
      };
    });
  });
  expect(runtime[0]).toEqual({
    id: 'enemy',
    sword: 'enemy/sword',
    target: 'enemy/sword',
  });
  expect(runtime[1].target).toBe('enemy/sword');
  const second = runtime[2];
  expect(second.sword).toBe(second.id + '/sword');
  expect(second.target).toBe('');
  expect(errors).toEqual([]);
});
