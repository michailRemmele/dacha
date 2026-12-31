import { useMemo, type FC, type ReactNode } from 'react';
import { DndContext, DragOverlay } from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Grip } from '@gravity-ui/icons';

import { useListDrag } from '../../hooks/use-list-drag';
import { Icon } from '../../../../components/icon';
import { NewItemTracker } from '../new-item-tracker';

import * as styles from './sortable-list.module.css';

const ACTIVE_ITEM_OPACITY = 0.5;

const Handle: FC<Record<string, unknown>> = (props) => (
  <Icon className={styles.handle} icon={<Grip />} {...props} />
);

interface SortableItemProps {
  id: string;
  render: (handle: ReactNode) => ReactNode;
}

const SortableItem: FC<SortableItemProps> = ({ id, render }) => {
  const { attributes, listeners, setNodeRef, transform, transition, active } =
    useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    ...(active?.id === id && { opacity: ACTIVE_ITEM_OPACITY }),
  };

  return (
    <div ref={setNodeRef} style={style}>
      {render(
        <Handle data-testid="sortable-handle" {...attributes} {...listeners} />,
      )}
    </div>
  );
};

/** @inline */
export interface SortableListProps<T> {
  /** Rows in the order you want to display them. */
  items: readonly T[];
  /** Return a unique key that follows the row when its position changes. */
  getKey: (item: T, index: number) => string;
  /** Place the handle inside each row. During a drag this also renders the preview. */
  renderItem: (item: T, index: number, handle: ReactNode) => ReactNode;
  /**
   * Called after a drop on a different row. Both indices start at zero in the
   * original list. Move the row at `from` to the position the target had at `to`.
   * Dropping A on C in `[A, B, C]` calls `onMove(0, 2)` for the order `[B, C, A]`.
   * The list skips the call if you cancel the drag, drop without a target
   * or change the keys or their order during the drag.
   */
  onMove: (from: number, to: number) => void;
  /** Defaults to true. Set to false to pass a null handle and disable sorting. */
  sortable?: boolean;
  /** Change this key when switching lists so existing sections do not open as new items. */
  resetKey?: string;
}

/**
 * Let users reorder rows with the pointer or keyboard. Your `onMove` handler
 * updates the data. Use {@link WidgetField.move} directly when the displayed
 * rows match the stored list in order and length.
 *
 * @example
 * ```tsx
 * import React from 'react';
 * import { SortableList, type WidgetProps } from 'dacha-workbench';
 *
 * type Page = { id: string; text: string };
 *
 * const Pages = ({ fields }: WidgetProps) => {
 *   const pages = fields.get('pages');
 *   const items = pages.value as readonly Page[];
 *   return (
 *     <SortableList
 *       items={items}
 *       getKey={(page) => page.id}
 *       renderItem={(page, index, handle) => (
 *         <div>{handle} {index + 1}. {page.text}</div>
 *       )}
 *       onMove={pages.move}
 *     />
 *   );
 * };
 * ```
 *
 * @typeParam T - The type of one item. The list infers it from `items`.
 * @param props - List data and callbacks.
 * @category Lists & Trees
 */
export const SortableList = <T,>({
  items,
  getKey,
  renderItem,
  onMove,
  sortable = true,
  resetKey,
}: SortableListProps<T>): ReactNode => {
  const keys = useMemo(
    () => items.map((item, index) => getKey(item, index)),
    [items, getKey],
  );

  const { activeIndex, dragProps } = useListDrag(keys, onMove);

  if (!sortable) {
    return (
      <NewItemTracker resetKey={resetKey}>
        {items.map((item, index) => (
          <div key={keys[index]}>{renderItem(item, index, null)}</div>
        ))}
      </NewItemTracker>
    );
  }

  const activeItem = items[activeIndex];

  return (
    <DndContext {...dragProps}>
      <SortableContext items={keys} strategy={verticalListSortingStrategy}>
        <NewItemTracker resetKey={resetKey}>
          {items.map((item, index) => (
            <SortableItem
              key={keys[index]}
              id={keys[index]}
              render={(handle): ReactNode => renderItem(item, index, handle)}
            />
          ))}
        </NewItemTracker>
      </SortableContext>
      <DragOverlay>
        {activeItem !== undefined ? (
          <div className={styles.dragOverlay}>
            {renderItem(activeItem, activeIndex, <Handle />)}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
};
