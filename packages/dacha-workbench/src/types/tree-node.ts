import type { TreeProps, DataNode } from 'antd/lib/tree';

import type { ExplorerRef } from '../project';

export interface ItemNode<T> extends DataNode {
  value?: T;
  parent?: ItemNode<T>;
  'data-testid'?: string;
}
export type ExplorerDataNode = ItemNode<ExplorerRef>;
export type TreeContextMenuItems<T = ExplorerRef> = (
  node: ItemNode<T> | undefined,
  selection: T[],
) => NonNullable<import('antd').MenuProps['items']>;
export type ExpandFn = Required<TreeProps>['onExpand'];
export type SelectFn<T extends DataNode = DataNode> = Required<
  TreeProps<T>
>['onSelect'];
export type DropFn<T extends DataNode = DataNode> = Required<
  TreeProps<T>
>['onDrop'];
