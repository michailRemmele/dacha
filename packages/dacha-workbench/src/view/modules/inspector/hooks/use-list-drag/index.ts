import { useCallback, useContext, useEffect, useState } from 'react';
import {
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DndContextProps,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';

import { arraysEqual } from '../../../../../utils/arrays-equal';
import { useBlockUndoRedo } from '../../../../hooks/use-block-undo-redo';
import { EditorWidgetContext } from '../../../../hooks/use-editor-widget';

interface ListDrag {
  activeIndex: number;
  dragProps: DndContextProps;
}

/**
 * Reorder a list with the pointer or keyboard using dnd-kit.
 * Cancel the move if the list changes during the drag.
 */
export const useListDrag = (
  keys: string[],
  onMove?: (from: number, to: number) => void,
): ListDrag => {
  const editor = useContext(EditorWidgetContext);
  const [drag, setDrag] = useState<{ keys: string[]; index: number }>();

  const handleEscape = useCallback((event: KeyboardEvent): void => {
    if (event.key === 'Escape') {
      event.stopPropagation();
    }
  }, []);

  // Let dnd-kit cancel the drag on document before Escape reaches the dialog
  // on window. Register first because the sensor can trigger cleanup mid-event.
  const onActivation = (): void => {
    if (editor) {
      document.addEventListener('keydown', handleEscape);
    }
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { onActivation }),
    useSensor(KeyboardSensor, {
      onActivation,
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  if (drag && !arraysEqual(drag.keys, keys)) {
    setDrag(undefined);
  }

  useBlockUndoRedo(drag !== undefined);

  useEffect(() => {
    if (drag) {
      return (): void => document.removeEventListener('keydown', handleEscape);
    }
  }, [drag, handleEscape]);

  return {
    activeIndex: drag?.index ?? -1,
    dragProps: {
      sensors,
      onDragStart: ({ active }): void => {
        const index = keys.indexOf(String(active.id));
        if (index >= 0) {
          setDrag({ keys, index });
        }
      },
      onDragCancel: () => setDrag(undefined),
      onDragEnd: ({ over }): void => {
        setDrag(undefined);
        if (!drag || !over) {
          return;
        }

        const to = keys.indexOf(String(over.id));
        if (to >= 0 && to !== drag.index) {
          onMove?.(drag.index, to);
        }
      },
    },
  };
};
