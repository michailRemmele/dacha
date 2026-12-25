import { useContext, useLayoutEffect } from 'react';

import { HotkeysContext } from '../../providers/hotkeys-provider';

/** Block project Undo and Redo during an interaction. Unmounting releases the block. */
export const useBlockUndoRedo = (active: boolean): void => {
  const { blockUndoRedo } = useContext(HotkeysContext);

  useLayoutEffect(() => {
    if (active) {
      return blockUndoRedo();
    }
  }, [active, blockUndoRedo]);
};
