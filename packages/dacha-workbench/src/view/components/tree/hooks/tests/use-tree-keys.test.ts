import { act, renderHook } from '@testing-library/react';
import type { DataNode } from 'antd/lib/tree';

import { useTreeKeys } from '../use-tree-keys';

jest.mock('../../../../../persistent-storage', () => ({
  persistentStorage: {},
}));

const createTree = (title: string): DataNode[] => [
  {
    key: 'scene',
    children: [{ key: 'parent', children: [{ key: 'child', title }] }],
  },
];

test('renaming the inspected node keeps a manually collapsed parent closed', () => {
  const { result, rerender } = renderHook(
    (tree) => useTreeKeys(tree, 'child'),
    {
      initialProps: createTree('Beacon'),
    },
  );
  expect(result.current.expandedKeys).toEqual(['scene', 'parent']);

  act(() => {
    result.current.setExpandedKeys(['scene']);
  });
  rerender(createTree('Light'));

  expect(result.current.expandedKeys).toEqual(['scene']);
});

test('moving an active node reveals its new ancestors and forgets missing branches', () => {
  const { result, rerender } = renderHook(
    (tree) => useTreeKeys(tree, 'child'),
    { initialProps: createTree('Beacon') },
  );

  act(() => {
    result.current.setExpandedKeys(['parent']);
  });
  rerender([{ key: 'scene', children: [{ key: 'child' }] }]);
  expect(result.current.expandedKeys).toEqual(['scene']);

  rerender([]);
  expect(result.current.expandedKeys).toEqual([]);
  rerender(createTree('Light'));
  expect(result.current.expandedKeys).toEqual(['scene', 'parent']);
});
