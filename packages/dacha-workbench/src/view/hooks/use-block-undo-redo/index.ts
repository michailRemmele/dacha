import { useContext, useLayoutEffect } from 'react';

import { HotkeysContext } from '../../providers/hotkeys-provider';

/**
 * Block project Undo and Redo during an interaction in Inspector or an editor.
 * Each call holds its own lock until active becomes false or the caller unmounts.
 * The interaction still handles Escape and text editing keeps its own history.
 * For example, call `useBlockUndoRedo(isDragging)` throughout a drag gesture.
 *
 * @category Commands
 */
export const useBlockUndoRedo = (active: boolean): void => {
  const { blockUndoRedo } = useContext(HotkeysContext);

  useLayoutEffect(() => {
    if (active) {
      return blockUndoRedo();
    }
  }, [active, blockUndoRedo]);
};
