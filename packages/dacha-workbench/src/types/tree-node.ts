import type { MenuProps, TreeProps } from 'antd';
import type { DataNode } from 'antd/lib/tree';

import type { ExplorerRef } from '../project';

export interface ItemNode<T> extends DataNode {
  value?: T;
  parent?: ItemNode<T>;
  'data-testid'?: string;
}

export type ExplorerSection = 'scenes' | 'templates' | 'assets';

export interface ExplorerDataNode extends ItemNode<ExplorerRef> {
  /** Only asset folders with a registered schema offer Add Asset. */
  assetKind?: string;
}

export type TreeMenuItems = NonNullable<MenuProps['items']>;

export type SelectFn<T extends DataNode = DataNode> = Required<
  TreeProps<T>
>['onSelect'];

export type DragStartFn<T extends DataNode = DataNode> = Required<
  TreeProps<T>
>['onDragStart'];

export type DropFn<T extends DataNode = DataNode> = Required<
  TreeProps<T>
>['onDrop'];
