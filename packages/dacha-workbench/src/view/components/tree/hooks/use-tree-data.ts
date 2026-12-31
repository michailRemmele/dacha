import { useMemo } from 'react';

import type { ItemNode } from '../../../../types/tree-node';

export type InputNode<T> = Omit<ItemNode<T>, 'children'> & {
  children?: readonly InputNode<T>[];
};

export const useTreeData = <T>(
  treeData: readonly InputNode<T>[],
  cutKeys?: readonly string[],
): ItemNode<T>[] => {
  return useMemo(() => {
    const cut = new Set(cutKeys);
    const parse = (nodes: readonly InputNode<T>[]): ItemNode<T>[] =>
      nodes.map((node) => ({
        ...node,
        children: node.children && parse(node.children),
        className: `${node.className ?? ''} ${cut.has(String(node.key)) ? 'tree-node_cut' : ''}`,
        'data-testid': 'explorer-tree-node',
      }));
    return parse(treeData);
  }, [treeData, cutKeys]);
};
