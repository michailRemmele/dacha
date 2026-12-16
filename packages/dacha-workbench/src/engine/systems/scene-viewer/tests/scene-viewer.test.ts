import { Actor, Transform, type SceneSystemOptions } from 'dacha';
import { SceneViewer } from '..';

import fixture from '../../../../../../../tests/fixtures/template-overrides.json';
import { Editor } from '../../../../editor';
import { CommanderStore } from '../../../../store';
import { SET } from '../../../../command-types';

jest.mock('../../../../utils/get-saved-selected-scene-id', () => ({
  getSavedSelectedSceneId: (): string => 'village',
}));

test('preview rebuilds only the active scene once per publication and detaches on destroy', () => {
  const editor = new Editor({
    ...fixture,
    scenes: [...fixture.scenes, { id: 'other', name: 'Other', actors: [] }],
  });
  const commands = new CommanderStore(editor);
  const scene = new Actor({ id: 'preview', name: 'Preview' });
  scene.appendChild(new Actor({ id: 'main', name: 'Main' }));
  const world = {
    data: { editor },
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    systemApi: { register: jest.fn(), unregister: jest.fn() },
  };
  const viewer = new SceneViewer({
    world,
    scene,
    mainActorId: 'main',
    assets: { acquire: jest.fn() },
  } as unknown as SceneSystemOptions);
  const appended = jest.spyOn(scene, 'appendChild');
  const notify = jest.fn();
  editor.subscribe(notify);
  commands.dispatch({
    scope: 'root',
    command: SET,
    options: { path: ['scenes', 'id:other', 'name'], value: 'Closed' },
  });
  expect(appended).not.toHaveBeenCalled();
  editor.execute((draft) =>
    draft.actors({ kind: 'scene', id: 'village' }).setOffsets([
      { id: 'house-1', offset: { x: 1, y: 2 } },
      { id: 'house-2/n-torch/n-fire', offset: { x: 3, y: 4 } },
    ]),
  );
  expect(appended).toHaveBeenCalledTimes(2);
  expect(notify).toHaveBeenCalledTimes(2);
  const position = scene
    .findChildById('house-2/n-torch/n-fire')!
    .getComponent(Transform).local.position;
  expect(position).toMatchObject({ x: 3, y: 4 });
  position.x = 999;
  const ref = {
    context: { kind: 'scene' as const, id: 'village' },
    id: 'house-2/n-torch/n-fire',
  };
  expect(editor.getSnapshot().actor(ref).transform.offset).toEqual({
    x: 3,
    y: 4,
  });
  commands.undo({ scope: 'root' });
  expect(appended).toHaveBeenCalledTimes(4);
  expect(editor.getSnapshot().game.scenes[1].name).toBe('Closed');
  editor.undo();
  expect(editor.getSnapshot().game.scenes[1].name).toBe('Other');
  editor.redo();
  expect(appended).toHaveBeenCalledTimes(4);
  commands.redo({ scope: 'root' });
  expect(appended).toHaveBeenCalledTimes(6);
  viewer.onSceneDestroy();
  editor.undo();
  expect(appended).toHaveBeenCalledTimes(6);
  expect(world.systemApi.unregister).toHaveBeenCalledTimes(1);
});
