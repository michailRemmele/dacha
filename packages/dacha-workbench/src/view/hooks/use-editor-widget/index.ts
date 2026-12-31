import { createContext, useContext } from 'react';

import type { Fields } from '../../../editor/widget-fields';

/** Access the root form and close only the opening that supplied these actions. */
interface EditorWidgetActions {
  fields: Fields;
  close(): void;
}

export const EditorWidgetContext = createContext<
  EditorWidgetActions | undefined
>(undefined);

/**
 * Read the root fields of the open editor, even from a nested form.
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
