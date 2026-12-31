import type { ReactNode } from 'react';

/** A tree row with an optional game value. Omit value for a group heading. */
export interface TreeNode<T> {
  /** Unique across the tree. Include the parent path for branch-local IDs. */
  key: string;
  title: ReactNode;
  value?: T;
  icon?: ReactNode;
  children?: readonly TreeNode<T>[];
  selectable?: boolean;
  disabled?: boolean;
}

type Expansion =
  | { expandedKeys?: never; onExpand?: never }
  | { expandedKeys: readonly string[]; onExpand: (keys: string[]) => void };

export type TreeProps<T, Node = TreeNode<T>> = Expansion & {
  treeData: readonly Node[];
  /** Return the node key for this value. */
  itemKey: (value: T) => string;
  selection: readonly T[];
  /** Reveal the ancestors of this key independently of selection. */
  activeKey?: string;
  cutKeys?: readonly string[];
  className?: string;
  showIcon?: boolean;
  onSelect?: (values: T[]) => void;
  onInspect?: (value: T | undefined) => void;
  onClickOutside?: () => void;
  draggable?: boolean;
  /** Check the destination and apply the move in your editor. */
  onDrop?: (sources: T[], target: T) => void;
};
