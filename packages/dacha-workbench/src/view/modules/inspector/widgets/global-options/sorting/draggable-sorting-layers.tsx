import { useMemo, useCallback, useState, FC } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import type { DragStartEvent, DragEndEvent } from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { type SortingLayer } from 'dacha/renderer';

import { DraggableSortingLayer } from './draggable-sorting-layer';
import { DragOverlayView } from './drag-overlay-view';

interface DraggablePanelsProps {
  layers: import('../../../../../../project/fields').WidgetField;
  sortingLayers: readonly SortingLayer[];
}

export const DraggableSortingLayers: FC<DraggablePanelsProps> = ({
  sortingLayers,
  layers,
}) => {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const [activeSortingLayer, setActiveSortingLayer] =
    useState<SortingLayer | null>();

  const panelsIds = useMemo(
    () => sortingLayers.map((panel) => panel.id),
    [sortingLayers],
  );

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      setActiveSortingLayer(
        sortingLayers.find((panel) => panel.id === event.active.id),
      );
    },
    [sortingLayers],
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;

      setActiveSortingLayer(null);

      if (!over || active.id === over?.id) {
        return;
      }

      const from = String(active.id);
      const to = String(over.id);
      if (panelsIds.includes(from) && panelsIds.includes(to)) {
        layers.move(from, to);
      }
    },
    [panelsIds, layers],
  );

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={panelsIds} strategy={verticalListSortingStrategy}>
        {sortingLayers.map((panel) => (
          <DraggableSortingLayer list={layers} key={panel.id} id={panel.id} />
        ))}
      </SortableContext>
      <DragOverlay>
        {activeSortingLayer && panelsIds.includes(activeSortingLayer.id) ? (
          <DragOverlayView list={layers} id={activeSortingLayer.id} />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
};
