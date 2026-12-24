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
