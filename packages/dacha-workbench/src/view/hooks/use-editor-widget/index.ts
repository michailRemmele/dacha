import { createContext, useContext } from 'react';

import type { Fields } from '../../../editor/widget-fields';

interface EditorWidgetActions {
  fields: Fields;
  close(): void;
}

export const EditorWidgetContext = createContext<
  EditorWidgetActions | undefined
>(undefined);

/**
 * Get the editor's root fields and close action for the lifetime of this window.
 *
 * @throws If called outside an EditorWidget editor.
 */
export const useEditorWidget = (): EditorWidgetActions => {
  const actions = useContext(EditorWidgetContext);
  if (!actions) {
    throw new Error(
      'useEditorWidget must be used inside an EditorWidget editor.',
    );
  }

  return actions;
};
