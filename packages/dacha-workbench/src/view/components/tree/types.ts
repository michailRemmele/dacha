import type { ReactNode } from 'react';

/**
 * One row of a {@link Tree}. Omit `value` for a group heading.
 *
 * @category Lists & Trees
 */
export interface TreeNode<T> {
  /** Unique across the tree. Include the parent path for branch-local IDs. */
  key: string;
  /** Text or React content to display in the row. */
  title: ReactNode;
  /** Game data passed to selection and drag handlers. */
  value?: T;
  /** Icon to show beside the title. */
  icon?: ReactNode;
  /** Rows to reveal when the user expands this group. */
  children?: readonly TreeNode<T>[];
  /** Set to false to exclude this row from selection. */
  selectable?: boolean;
  /** Disable interaction with this row. */
  disabled?: boolean;
}

type Expansion =
  | { expandedKeys?: never; onExpand?: never }
  | {
      /** Keys of the groups you want open. Requires `onExpand`. */
      expandedKeys: readonly string[];
      /** Receive the proposed set of open groups. Update `expandedKeys` to accept it. */
      onExpand: (keys: string[]) => void;
    };

/** @inline */
export type TreeProps<T, Node = TreeNode<T>> = Expansion & {
  /** Top-level rows. Give every node a unique key across all branches. */
  treeData: readonly Node[];
  /** Return the same key that identifies this value in `treeData`. */
  itemKey: (value: T) => string;
  /** Currently selected values. Use an empty array for no selection. */
  selection: readonly T[];
  /** Reveal this row without changing selection when the tree manages expansion. */
  activeKey?: string;
  /** Dim the rows with these keys after a cut. */
  cutKeys?: readonly string[];
  /** CSS class for the tree. */
  className?: string;
  /** Show node icons. Defaults to true. */
  showIcon?: boolean;
  /** Receive the selected values. Update `selection` to show the change. */
  onSelect?: (values: T[]) => void;
  /** Show details for one value. Clear the details when the value is undefined. */
  onInspect?: (value: T | undefined) => void;
  /** Called when the user clicks the empty area around the tree. */
  onClickOutside?: () => void;
  /** Enable dragging rows that have values. Defaults to false. */
  draggable?: boolean;
  /** Receive the dragged values and the target value. Check and apply the move yourself. */
  onDrop?: (sources: T[], target: T) => void;
};
