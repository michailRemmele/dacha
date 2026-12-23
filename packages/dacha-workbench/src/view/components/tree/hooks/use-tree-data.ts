import { useMemo } from 'react';

import type { ItemNode } from '../../../../types/tree-node';

export const useTreeData = <T>(
  treeData: ItemNode<T>[],
  cutKeys?: string[],
): ItemNode<T>[] => {
  return useMemo(() => {
    const cut = new Set(cutKeys);
    const parse = (nodes: ItemNode<T>[]): ItemNode<T>[] =>
      nodes.map((node) => ({
        ...node,
        children: node.children && parse(node.children as ItemNode<T>[]),
        className: `${node.className ?? ''} ${cut.has(String(node.key)) ? 'tree-node_cut' : ''}`,
        'data-testid': 'explorer-tree-node',
      }));
    return parse(treeData);
  }, [treeData, cutKeys]);
};
