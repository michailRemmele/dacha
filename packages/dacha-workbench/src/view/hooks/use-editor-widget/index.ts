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
 * Read the root fields of the open editor, even from a nested form.
 * Closing the editor also disables edits through these fields and their children.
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
