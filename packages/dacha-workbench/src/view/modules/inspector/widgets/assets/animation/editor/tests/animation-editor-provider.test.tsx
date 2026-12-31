import { useContext, type ContextType } from 'react';
import { act, renderHook, type RenderHookResult } from '@testing-library/react';
import { Animation, getSchema } from 'dacha';

import { createTestEditor } from '../../../../../../../../editor/tests/create-test-editor';
import { HotkeysScopeProvider } from '../../../../../../../providers/hotkeys-provider';
import { EditorContext } from '../../../../../../../providers/editor-provider/editor-provider';
import { AnimationEditorContext, AnimationEditorProvider } from '../providers';
import { setInitialState } from '../entries';

type AnimationWindow = RenderHookResult<
  ContextType<typeof AnimationEditorContext>,
  unknown
>;

interface AnimationFixture {
  editor: ReturnType<typeof createTestEditor>;
  open(): AnimationWindow;
}

const history = { key: 'animation-target' };

const createAnimation = (states: object[]): AnimationFixture => {
  const schema = getSchema(Animation)!.fields;
  const editor = createTestEditor({
    assets: [
      {
        id: 'player',
        name: 'Player',
        kind: Animation.assetName,
        data: { states, initialState: '' },
      },
    ],
  });

  const open = (): AnimationWindow => {
    const scope = { getTarget: (): typeof history => history };
    return renderHook(() => useContext(AnimationEditorContext), {
      wrapper: ({ children }) => (
        <EditorContext.Provider value={editor}>
          <HotkeysScopeProvider scope={scope}>
            <AnimationEditorProvider assetId="player" schema={schema}>
              <>{children}</>
            </AnimationEditorProvider>
          </HotkeysScopeProvider>
        </EditorContext.Provider>
      ),
    });
  };

  return { editor, open };
};

test('a closed window cannot edit a reopened animation or clear its redo', () => {
  const state = { id: 'run', name: 'Run', speed: 1 };
  const { editor, open } = createAnimation([state]);
  const first = open();
  const fields = first.result.current.fields;
  const run = fields.get('states').item('run');

  act(() => {
    run.edit((draft) => {
      draft.set('speed', 2);
      draft.set('name', 'Sprint');
    });
  });
  const edited = editor.getSnapshot().game;

  first.unmount();
  editor.undo(history);

  const next = open();
  expect(next.result.current.fields.values.states).toEqual([state]);
  const before = editor.getSnapshot();

  act(() => {
    run.get('speed').set(3);
    setInitialState(fields, ['states', 'id:run']);
  });
  expect(editor.getSnapshot()).toBe(before);

  act(() => editor.redo(history));
  expect(editor.getSnapshot().game).toEqual(edited);
  expect(next.result.current.fields.values.states).toEqual([
    { ...state, name: 'Sprint', speed: 2 },
  ]);
});

test('removing selected frames keeps surviving rows, then falls back to the substate and group', () => {
  const timeline = { frames: [{ id: 'first' }, { id: 'last' }] };
  const { editor, open } = createAnimation([
    { id: 'group', type: 'group', substates: [{ id: 'run', timeline }] },
  ]);
  const { result } = open();
  const group = ['states', 'id:group'];
  const run = group.concat('substates', 'id:run');
  const first = run.concat('timeline', 'frames', 'id:first');
  const last = run.concat('timeline', 'frames', 'id:last');
  const substates = result.current.fields
    .get('states')
    .item('group')
    .get('substates');
  const frames = substates.item('run').get('timeline').object().get('frames');

  act(() => {
    result.current.selectEntities([first, last]);
    result.current.inspectEntity(last);
  });
  act(() => result.current.commands.copy());
  act(() => frames.remove('last'));
  expect(result.current.selectedPaths).toEqual([first]);
  expect(result.current.inspectedEntity?.path).toEqual(first);

  act(() => editor.undo());
  const before = editor.getSnapshot();
  act(() => result.current.commands.paste());
  expect(editor.getSnapshot()).toBe(before);
  act(() => editor.redo());

  act(() => result.current.commands.delete());
  expect(result.current.inspectedEntity?.path).toEqual(run);
  act(() => substates.remove('run'));
  expect(result.current.inspectedEntity?.path).toEqual(group);
  act(() => result.current.commands.delete());
  expect(result.current.inspectedEntity).toBeUndefined();
  expect(result.current.selectedPaths).toEqual([]);
});
