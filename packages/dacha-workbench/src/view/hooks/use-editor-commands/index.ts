import { useContext } from 'react';

import type { EditorCommands } from '../../providers/hotkeys-provider';
import { useClipboardCommands } from '../use-clipboard-commands';
import { EditorWidgetContext } from '../use-editor-widget';

export type { EditorCommands };

/**
 * Register commands once inside an {@link EditorWidget}, above repeated rows
 * and drag previews. Pass handlers for the current selection on each render.
 * Unmounting the component releases the commands.
 *
 * @example
 * Enable Delete only when a page is selected.
 * ```tsx
 * import { useEditorCommands, useEditorWidget } from 'dacha-workbench';
 *
 * const usePageCommands = (pageId?: string) => {
 *   const { fields } = useEditorWidget();
 *   const pages = fields.get('pages');
 *   useEditorCommands({
 *     delete: pageId === undefined ? undefined : () => pages.remove(pageId),
 *   });
 * };
 * ```
 *
 * @throws Outside an EditorWidget editor or if another registration is active.
 * @category Commands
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
