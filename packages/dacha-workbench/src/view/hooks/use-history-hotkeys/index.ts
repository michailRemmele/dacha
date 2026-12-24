import { useContext, useLayoutEffect } from 'react';

import type { HistoryContext } from '../../../editor';
import {
  HotkeysContext,
  HotkeysScopeContext,
} from '../../providers/hotkeys-provider';
import { useEditor } from '../use-editor';

export const useHistoryHotkeys = (context?: HistoryContext): void => {
  const editor = useEditor();
  const scope = useContext(HotkeysScopeContext);
  const { addHotkeyListener, removeHotkeyListener } =
    useContext(HotkeysContext);

  useLayoutEffect(() => {
    const undo = (): void => editor.undo(context);
    const redo = (): void => editor.redo(context);

    addHotkeyListener(scope, 'undo', undo);
    addHotkeyListener(scope, 'redo', redo);

    return (): void => {
      removeHotkeyListener(scope, 'undo', undo);
      removeHotkeyListener(scope, 'redo', redo);
    };
  }, [editor, context, scope, addHotkeyListener, removeHotkeyListener]);
};
