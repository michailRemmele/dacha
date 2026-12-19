import { act, renderHook } from '@testing-library/react';

import { createTestEditor } from '../../../../../../editor/tests/create-test-editor';
import { useFields } from '..';

jest.mock('../../../../../hooks/use-editor', () => ({
  useEditor: (): typeof mockEditor => mockEditor,
}));

const mockEditor = createTestEditor({
  systems: [{ name: 'Choices', options: { mode: 'original' } }],
});

test('a callback from a replaced schema or an unmounted widget cannot edit its successor', () => {
  const owner = { kind: 'system', name: 'Choices' } as const;

  const { result, rerender, unmount } = renderHook(
    (schema) => useFields(owner, schema),
    { initialProps: { fields: [] } },
  );
  const first = result.current!.get('mode');
  rerender({ fields: [] });
  const next = result.current!.get('mode');
  const before = mockEditor.getSnapshot();
  act(() => first.set('stale'));
  expect(mockEditor.getSnapshot()).toBe(before);
  unmount();
  next.set('closed');
  expect(mockEditor.getSnapshot()).toBe(before);
});
