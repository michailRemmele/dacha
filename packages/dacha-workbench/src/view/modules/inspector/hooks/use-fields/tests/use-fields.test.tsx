import { act, renderHook } from '@testing-library/react';

import { createTestEditor } from '../../../../../../editor/tests/create-test-editor';
import type { WidgetField } from '../../../../../../project/fields';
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

  const original = result.current!.get('mode');
  const replacement = { fields: [] };
  rerender({ name: 'First', schema: replacement });
  expectExpired(original);

  const first = result.current!.get('mode');
  rerender({ name: 'Second', schema: replacement });
  expectExpired(first);

  const second = result.current!.get('mode');
  act(() => mockEditor.execute((draft) => draft.systems.remove('Second')));
  expect(result.current).toBeUndefined();
  act(() => mockEditor.undo());
  expectExpired(second);

  const restored = result.current!.get('mode');
  unmount();
  expectExpired(restored);

  mockEditor.redo();
  expect(mockEditor.getSnapshot().systems.find('Second')).toBeUndefined();
});
