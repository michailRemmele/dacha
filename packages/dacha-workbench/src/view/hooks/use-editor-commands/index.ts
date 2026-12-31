import { useContext } from 'react';

import type { EditorCommands } from '../../providers/hotkeys-provider';
import { useClipboardCommands } from '../use-clipboard-commands';
import { EditorWidgetContext } from '../use-editor-widget';

export type { EditorCommands };

/**
 * Connect the editor's current selection to Edit menu actions and shortcuts.
 * Unavailable commands stay in this editor. Unmounting releases the registration.
 *
 * @throws Outside an EditorWidget editor or if another registration is active.
 */
export const useEditorCommands = (commands: EditorCommands): void => {
  const editor = useContext(EditorWidgetContext);
  if (!editor) {
    throw new Error(
      'useEditorCommands must be used inside an EditorWidget editor.',
    );
  }

  useClipboardCommands(commands);
};
