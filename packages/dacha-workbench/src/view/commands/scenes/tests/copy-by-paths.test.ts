jest.mock('dacha', () => ({
  ...jest.requireActual('../../../../../../dacha/src/engine/reference'),
  ...jest.requireActual('../../../../../../dacha/src/engine/decorators'),
}));

import { DefineComponent, ReferenceWalker } from 'dacha';
import type { ActorDefinition, SceneDefinition } from 'dacha';

import fixture from '../../../../../../../tests/fixtures/template-overrides.json';
import { ROOT_SCOPE } from '../../../../consts/scopes';
import { copyByPaths } from '../copy-by-paths';
import { runCommand } from '../../tests/run-command';

@DefineComponent({
  name: 'Wire',
  fields: [
    { name: 'door', type: 'actor' },
    { name: 'restart', type: 'scene' },
    { name: 'doors', type: 'actor', multiple: true },
  ],
})
class Wire {}

const context = { walker: new ReferenceWalker([Wire]) };

const wired = (id: string, config: Record<string, unknown>): ActorDefinition => ({
  id,
  name: id,
  children: [],
  components: [{ name: 'Wire', config }],
});

const project = {
  scenes: [
    {
      id: 'level',
      name: 'Level',
      actors: [
        wired('lever', { door: 'door', restart: 'level' }),
        wired('door', { door: '', restart: '' }),
      ],
    },
  ],
  templates: [],
};

const LEVEL_ACTORS = ['scenes', 'id:level', 'actors'];

const wire = (actor: ActorDefinition): Record<string, unknown> =>
  actor.components?.[0].config ?? {};

const copyActors = (ids: string[]): ActorDefinition[] => {
  const store = runCommand(
    project,
    copyByPaths(
      ids.map((id) => [...LEVEL_ACTORS, `id:${id}`]),
      LEVEL_ACTORS,
    ),
    context,
  );
  return (store.get(LEVEL_ACTORS) as ActorDefinition[]).slice(2);
};

describe('scenes copyByPaths', () => {
  it('points the copy of a scene at its own copied actors and at itself', () => {
    const store = runCommand(
      project,
      copyByPaths([['scenes', 'id:level']], ['scenes']),
      context,
    );

    const [original, copy] = store.get(['scenes']) as SceneDefinition[];
    const [lever, door] = copy.actors;
    expect(copy.id).not.toBe('level');
    expect(door.id).not.toBe('door');
    expect(wire(lever)).toEqual({ door: door.id, restart: copy.id });
    expect(wire(original.actors[0])).toEqual({
      door: 'door',
      restart: 'level',
    });
  });

  it('points actors copied together at each other', () => {
    const [lever, door] = copyActors(['lever', 'door']);

    expect(door.id).not.toBe('door');
    expect(wire(lever).door).toBe(door.id);
  });

  it('copies qualified actor references and restores the same IDs on redo', () => {
    const scene = structuredClone(fixture.scenes[0]) as SceneDefinition;
    const source = scene.actors[0];
    const target = 'n-torch/n-fire';
    const doors = [
      'house-1/n-side-torch/n-fire',
      'scene-torch/n-fire',
      'house-2/n-torch/n-fire',
    ];
    source.overrides![target]!.addedComponents = [
      { name: 'Wire', config: { doors } },
    ];
    const actorsPath = ['scenes', 'id:village', 'actors'];
    const store = runCommand(
      { scenes: [scene], templates: fixture.templates },
      copyByPaths([[...actorsPath, 'id:house-1']], actorsPath),
      context,
    );

    const actors = store.get(actorsPath) as ActorDefinition[];
    const copy = actors[2];
    const edit = copy.overrides![target]!;
    const added = edit.addedChildren![0];
    expect(copy.templateId).toBe('lit-house');
    expect(copy.id).not.toBe(source.id);
    expect(added.id).not.toBe('scene-torch');
    expect(edit.addedComponents![0].config.doors).toEqual([
      copy.id + '/n-side-torch/n-fire',
      added.id + '/n-fire',
      doors[2],
    ]);
    const expected = structuredClone(actors);
    store.undo({ scope: ROOT_SCOPE });
    expect(store.get(actorsPath)).toEqual(scene.actors);
    store.redo({ scope: ROOT_SCOPE });
    expect(store.get(actorsPath)).toEqual(expected);
  });

  it('scopes actor IDs to their scene and keeps references to other entity types', () => {
    const scenes = ['one', 'two'].map((id) => ({
      id,
      name: id,
      actors: [
        {
          id: 'one',
          name: 'Instance',
          templateId: 'one',
          overrides: {
            '': { components: { Wire: { door: 'one/flame', restart: 'two' } } },
          },
        },
      ],
    }));
    const store = runCommand(
      {
        scenes,
        templates: [
          {
            ...wired('one', {}),
            children: [wired('flame', {})],
          },
        ],
      },
      copyByPaths(
        scenes.map(({ id }) => ['scenes', 'id:' + id]),
        ['scenes'],
      ),
      context,
    );
    const copies = (store.get(['scenes']) as SceneDefinition[]).slice(2);
    for (const scene of copies) {
      const actor = scene.actors[0];
      expect(actor.templateId).toBe('one');
      expect(actor.overrides!['']!.components!.Wire).toEqual({
        door: actor.id + '/flame',
        restart: copies[1].id,
      });
    }
  });

  it('keeps a reference to an actor that was not copied', () => {
    const [lever] = copyActors(['lever']);

    expect(wire(lever).door).toBe('door');
  });
});
