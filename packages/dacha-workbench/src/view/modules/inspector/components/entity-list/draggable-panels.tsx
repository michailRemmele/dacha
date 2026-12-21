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
  arrayMove,
} from '@dnd-kit/sortable';

import { NewItemTracker } from '../new-item-tracker';

import { DraggableEntityPanel } from './draggable-entity-panel';
import { DragOverlayEntity } from './drag-overlay-entity';
import type { PanelsProps } from './panels';
import type { Entity } from './types';

interface DraggablePanelsProps extends PanelsProps {
  onDragEntity?: (from: number, to: number) => void;
}

export const DraggablePanels: FC<DraggablePanelsProps> = ({
  panels,
  target,
  onDragEntity,
}) => {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const [draggablePanels, setDraggablePanels] = useState<Entity[]>(panels);
  const [prevPanels, setPrevPanels] = useState<Entity[]>(panels);
  if (panels !== prevPanels) {
    setPrevPanels(panels);
    setDraggablePanels(panels);
  }

  const [activePanel, setActivePanel] = useState<Entity | null>();

  const panelsIds = useMemo(
    () => draggablePanels.map((panel) => panel.id),
    [draggablePanels],
  );

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      setActivePanel(
        draggablePanels.find((panel) => panel.id === event.active.id),
      );
    },
    [draggablePanels],
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;

      setActivePanel(null);

      if (!over || active.id === over?.id) {
        return;
      }

      const activePanelIndex = draggablePanels.findIndex(
        (panel) => panel.id === active.id,
      );
      const overPanelIndex = draggablePanels.findIndex(
        (panel) => panel.id === over.id,
      );

      if (activePanelIndex < 0 || overPanelIndex < 0) {
        return;
      }

      setDraggablePanels(
        arrayMove(draggablePanels, activePanelIndex, overPanelIndex),
      );
      onDragEntity?.(activePanelIndex, overPanelIndex);
    },
    [draggablePanels, onDragEntity],
  );

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={panelsIds} strategy={verticalListSortingStrategy}>
        <NewItemTracker resetKey={target.kind}>
          {draggablePanels.map((entity) => (
            <DraggableEntityPanel
              key={entity.id}
              entity={entity}
              target={target}
            />
          ))}
        </NewItemTracker>
      </SortableContext>
      <DragOverlay>
        {activePanel ? (
          <DragOverlayEntity entity={activePanel} target={target} />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
};
