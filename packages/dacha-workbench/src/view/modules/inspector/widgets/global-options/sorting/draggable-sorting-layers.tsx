import { useMemo, type FC } from 'react';
import { DndContext, DragOverlay } from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import type { SortingLayer } from 'dacha/renderer';

import type { WidgetField } from '../../../../../../editor/widget-fields';
import { useListDrag } from '../../../hooks/use-list-drag';
import { DraggableSortingLayer } from './draggable-sorting-layer';
import { DragOverlayView } from './drag-overlay-view';

interface DraggablePanelsProps {
  layers: WidgetField;
  sortingLayers: readonly SortingLayer[];
}

export const DraggableSortingLayers: FC<DraggablePanelsProps> = ({
  sortingLayers,
  layers,
}) => {
  const keys = useMemo(
    () => sortingLayers.map((layer) => layer.id),
    [sortingLayers],
  );
  const { activeIndex, dragProps } = useListDrag(keys, (from, to) =>
    layers.move(keys[from], keys[to]),
  );
  const activeSortingLayer = sortingLayers[activeIndex];

  return (
    <DndContext {...dragProps}>
      <SortableContext items={keys} strategy={verticalListSortingStrategy}>
        {sortingLayers.map((panel) => (
          <DraggableSortingLayer list={layers} key={panel.id} id={panel.id} />
        ))}
      </SortableContext>
      <DragOverlay>
        {activeSortingLayer ? (
          <DragOverlayView list={layers} id={activeSortingLayer.id} />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
};
