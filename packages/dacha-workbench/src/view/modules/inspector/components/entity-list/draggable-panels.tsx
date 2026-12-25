import { useMemo, FC } from 'react';
import { DndContext, DragOverlay } from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';

import { useListDrag } from '../../hooks/use-list-drag';
import { NewItemTracker } from '../new-item-tracker';

import { DraggableEntityPanel } from './draggable-entity-panel';
import { DragOverlayEntity } from './drag-overlay-entity';
import type { Entity, EntityTarget } from './types';

interface DraggablePanelsProps {
  panels: Entity[];
  target: EntityTarget;
  onDragEntity?: (from: number, to: number) => void;
}

export const DraggablePanels: FC<DraggablePanelsProps> = ({
  panels,
  target,
  onDragEntity,
}) => {
  const keys = useMemo(() => panels.map((panel) => panel.id), [panels]);
  const { activeIndex, dragProps } = useListDrag(keys, onDragEntity);
  const activePanel = panels[activeIndex];

  return (
    <DndContext {...dragProps}>
      <SortableContext items={keys} strategy={verticalListSortingStrategy}>
        <NewItemTracker resetKey={target.kind}>
          {panels.map((entity) => (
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
