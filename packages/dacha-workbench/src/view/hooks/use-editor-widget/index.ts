import { createContext, useContext } from 'react';

import type { Fields } from '../../../editor/widget-fields';

/** @inline */
interface EditorWidgetActions {
  /** The current form for the target you opened in Inspector. */
  fields: Fields;
  /** Accept the active Workbench input and close this window. */
  close(): void;
}

export const EditorWidgetContext = createContext<
  EditorWidgetActions | undefined
>(undefined);

/**
 * Call this hook inside the component opened by {@link EditorWidget}.
 * It returns the current `fields` and a `close()` action. Field actions expire
 * when the window closes, even if you open the same form again.
 *
 * @throws If called outside an EditorWidget editor.
 * @category Widgets & Editors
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
