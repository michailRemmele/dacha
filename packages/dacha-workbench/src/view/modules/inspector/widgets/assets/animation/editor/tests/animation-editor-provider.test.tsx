import { useContext } from 'react';
import { act, renderHook, type RenderHookResult } from '@testing-library/react';
import { Animation, getSchema } from 'dacha';

import { createTestEditor } from '../../../../../../../../editor/tests/create-test-editor';
import type { Fields } from '../../../../../../../../project/fields';
import { EditorContext } from '../../../../../../../providers/editor-provider/editor-provider';
import { AnimationEditorContext, AnimationEditorProvider } from '../providers';
import { setInitialState } from '../entries';

test('a closed window cannot edit a reopened animation or clear its redo', () => {
  const id = 'player';
  const schema = getSchema(Animation)!.fields;
  const state = { id: 'run', name: 'Run', speed: 1 };
  const editor = createTestEditor({
    assets: [
      {
        id,
        name: 'Player',
        kind: Animation.assetName,
        data: { states: [state], initialState: '' },
      },
    ],
  });

  const open = (): RenderHookResult<Fields, unknown> =>
    renderHook(() => useContext(AnimationEditorContext).fields, {
      wrapper: ({ children }) => (
        <EditorContext.Provider value={editor}>
          <AnimationEditorProvider id={id} schema={schema}>
            <>{children}</>
          </AnimationEditorProvider>
        </EditorContext.Provider>
      ),
    });

  const first = open();
  const fields = first.result.current;
  const run = fields.get('states').item('run');

  act(() => {
    run.edit((draft) => {
      draft.set('speed', 2);
      draft.set('name', 'Sprint');
    });
  });
  const edited = editor.getSnapshot().game;

  first.unmount();
  editor.undo({ assetId: id });

  const next = open();
  expect(next.result.current.values.states).toEqual([state]);
  const before = editor.getSnapshot();

  act(() => {
    run.get('speed').set(3);
    setInitialState(fields, ['states', 'id:run']);
  });
  expect(editor.getSnapshot()).toBe(before);

  act(() => editor.redo({ assetId: id }));
  expect(editor.getSnapshot().game).toEqual(edited);
  expect(next.result.current.values.states).toEqual([
    { ...state, name: 'Sprint', speed: 2 },
  ]);
});
