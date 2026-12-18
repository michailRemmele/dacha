import { act, renderHook } from '@testing-library/react';

import { createTestStore } from '../../../../../../store/tests/create-test-store';
import { useFields } from '..';

jest.mock('../../../../../hooks/use-editor', () => ({
  useEditor: (): typeof mockStore.editor => mockStore.editor,
}));

const mockStore = createTestStore({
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
  const before = mockStore.editor.getSnapshot();
  act(() => first.set('stale'));
  expect(mockStore.editor.getSnapshot()).toBe(before);
  unmount();
  next.set('closed');
  expect(mockStore.editor.getSnapshot()).toBe(before);
});
