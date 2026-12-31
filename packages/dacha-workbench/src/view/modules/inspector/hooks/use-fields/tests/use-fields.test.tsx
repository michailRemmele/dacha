import { act, renderHook } from '@testing-library/react';

import { createTestEditor } from '../../../../../../editor/tests/create-test-editor';
import {
  openFieldTarget,
  type WidgetField,
} from '../../../../../../editor/widget-fields';
import { ProjectSchemas } from '../../../../../../schema/project-schemas';
import { useFields } from '..';

jest.mock('../../../../../hooks/use-editor', () => ({
  useEditor: (): typeof mockEditor => mockEditor,
}));

const mockEditor = createTestEditor({
  systems: ['First', 'Second'].map((name) => ({
    name,
    options: { mode: 'original' },
  })),
});

test('fields expire when the schema, owner or mounted target changes', () => {
  const schema = { fields: [] };
  const { result, rerender, unmount } = renderHook(
    ({ name, schema }) => useFields({ kind: 'system', name }, schema),
    { initialProps: { name: 'First', schema } },
  );

  const expectExpired = (field: WidgetField): void => {
    const before = mockEditor.getSnapshot();
    act(() => field.set('stale'));
    expect(mockEditor.getSnapshot()).toBe(before);
  };

  const original = result.current!;
  const project = mockEditor.getSnapshot();
  expect(() => openFieldTarget({ ...original }, project)).toThrow(
    /supplied by Workbench/,
  );
  const replacement = { fields: [] };
  rerender({ name: 'First', schema: replacement });
  expectExpired(original.get('mode'));
  expect(() => openFieldTarget(original, project)).toThrow(/current Inspector/);

  const first = result.current!.get('mode');
  rerender({ name: 'Second', schema: replacement });
  expectExpired(first);

  const second = result.current!;
  const edit = jest.fn();
  act(() => {
    mockEditor.execute((draft) => draft.systems.remove('Second'));
    second.edit(edit);
  });
  expect(edit).not.toHaveBeenCalled();
  expect(result.current).toBeUndefined();
  act(() => mockEditor.undo());
  expectExpired(second.get('mode'));

  const previous = result.current!;
  act(() => {
    mockEditor.reconcile([], new ProjectSchemas());
    previous.edit(edit);
  });
  expect(edit).not.toHaveBeenCalled();
  expectExpired(previous.get('mode'));

  act(() => mockEditor.redo());
  expect(mockEditor.getSnapshot().systems.find('Second')).toBeUndefined();
  act(() => mockEditor.undo());

  const restored = result.current!.get('mode');
  act(() => restored.set('updated'));
  expect(result.current!.values.mode).toBe('updated');
  unmount();
  expectExpired(restored);
});
