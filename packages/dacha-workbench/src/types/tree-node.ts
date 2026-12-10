import type { TreeProps, DataNode } from 'antd/lib/tree';

export interface ExplorerDataNode extends DataNode {
  path: string[];
  parent?: ExplorerDataNode;
  'data-testid'?: string;
}

export type TreeContextMenuItems = (
  node: ExplorerDataNode | undefined,
  selection: string[][],
) => NonNullable<import('antd').MenuProps['items']>;

export type ExpandFn = Required<TreeProps>['onExpand'];
export type SelectFn<T extends DataNode = DataNode> = Required<
  TreeProps<T>
>['onSelect'];
export type DropFn<T extends DataNode = DataNode> = Required<
  TreeProps<T>
>['onDrop'];
