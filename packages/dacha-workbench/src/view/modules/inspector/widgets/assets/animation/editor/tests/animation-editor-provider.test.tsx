import {
  useContext,
  type ContextType,
  type FC,
  type PropsWithChildren,
} from 'react';
import { act, renderHook } from '@testing-library/react';

import { createTestEditor } from '../../../../../../../../editor/tests/create-test-editor';
import { createFields } from '../../../../../../../../editor/widget-fields';
import { EditorWidgetContext } from '../../../../../../../hooks/use-editor-widget';
import { useProject } from '../../../../../../../hooks/use-project';
import { HotkeysScopeProvider } from '../../../../../../../providers/hotkeys-provider';
import { EditorContext } from '../../../../../../../providers/editor-provider/editor-provider';
import { AnimationEditorContext, AnimationEditorProvider } from '../providers';

jest.mock('../../../../../../../providers/engine-provider', () => ({}));
jest.mock('../../../../../../../../persistent-storage', () => ({
  persistentStorage: { get: jest.fn() },
}));

interface OpenAnimation {
  editor: ReturnType<typeof createTestEditor>;
  result: { current: ContextType<typeof AnimationEditorContext> };
}

const openAnimation = (states: object[]): OpenAnimation => {
  const owner = {
    kind: 'asset',
    id: 'player',
    assetKind: 'animation',
  } as const;
  const editor = createTestEditor({
    assets: [
      {
        id: owner.id,
        name: 'Player',
        kind: owner.assetKind,
        data: { states, initialState: '' },
      },
    ],
  });
  const source = editor.getSnapshot().findFields(owner)!;
  const widget = editor.openWidget(
    createFields(source, owner, {}, { current: editor }),
  )!;

  const Panel: FC<PropsWithChildren> = ({ children }) => {
    const project = useProject((project) => project);
    return (
      <EditorWidgetContext.Provider
        value={{
          fields: widget.getFields(project)!,
          close: () => widget.close(),
        }}
      >
        <AnimationEditorProvider>{children}</AnimationEditorProvider>
      </EditorWidgetContext.Provider>
    );
  };

  const { result } = renderHook(() => useContext(AnimationEditorContext), {
    wrapper: ({ children }) => (
      <EditorContext.Provider value={editor}>
        <HotkeysScopeProvider>
          <Panel>{children}</Panel>
        </HotkeysScopeProvider>
      </EditorContext.Provider>
    ),
  });

  return { editor, result };
};

test('pasting reads the updated frame from its original timeline even with matching IDs', () => {
  const { result } = openAnimation(
    ['left', 'right'].map((id) => ({
      id,
      type: 'individual',
      timeline: { frames: [{ id: 'same', fields: [] }] },
    })),
  );
  const source = ['states', 'id:left', 'timeline', 'frames', 'id:same'];
  const target = ['states', 'id:right'];

  act(() => result.current.selectEntities([source]));
  act(() => result.current.commands.copy('frames'));
  const states = result.current.fields.get('states');
  const frame = states
    .item('left')
    .get('timeline')
    .object()
    .get('frames')
    .item('same');
  const updated = [{ id: 'speed', value: 12 }];
  act(() => frame.get('fields').set(updated));
  act(() => {
    result.current.selectEntities([target]);
    result.current.inspectEntity(target);
  });
  act(() => result.current.commands.paste!());

  const frames = result.current.fields
    .get('states')
    .item('right')
    .get('timeline')
    .object()
    .get('frames');
  expect(frames.value).toEqual([
    { id: 'same', fields: [] },
    { id: expect.any(String), fields: updated },
  ]);
});

test('removing selected frames keeps surviving rows, then falls back to the substate and group', () => {
  const timeline = { frames: [{ id: 'first' }, { id: 'last' }] };
  const { editor, result } = openAnimation([
    { id: 'group', type: 'group', substates: [{ id: 'run', timeline }] },
  ]);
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
  expect(result.current.commands.paste).toBeUndefined();
  act(() => editor.redo());

  act(() => result.current.commands.delete());
  expect(result.current.inspectedEntity?.path).toEqual(run);
  act(() => substates.remove('run'));
  expect(result.current.inspectedEntity?.path).toEqual(group);
  act(() => result.current.commands.delete());
  expect(result.current.inspectedEntity).toBeUndefined();
  expect(result.current.selectedPaths).toEqual([]);
});
