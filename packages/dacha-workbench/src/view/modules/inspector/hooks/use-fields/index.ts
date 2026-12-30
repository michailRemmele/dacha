import { useLayoutEffect, useMemo } from 'react';

import type { HistoryContext } from '../../../../../editor';
import { createFields, type Fields } from '../../../../../project/fields';
import type { FieldOwner } from '../../../../../project/fields/owner';
import { targetKey } from '../../../../../project/fields/target';
import type { WidgetSchema } from '../../../../../types/widget-schema';
import { useEditor } from '../../../../hooks/use-editor';
import { useProject } from '../../../../hooks/use-project';

/**
 * Bind a widget's schema to the owner's current values and undoable edits.
 * Edits belong to the project unless a widget editor supplies its history context.
 * Callbacks expire when the binding changes or the widget unmounts.
 */
export const useFields = (
  owner: FieldOwner,
  schema: WidgetSchema,
  context?: HistoryContext,
): Fields | undefined => {
  const editor = useEditor();
  const source = useProject(
    (project) => project.findFields(owner),
    (a, b) =>
      a?.schemas === b?.schemas &&
      a?.values === b?.values &&
      a?.overrides === b?.overrides &&
      a?.added === b?.added,
  );

  const key = targetKey(owner);
  const lifetime = useMemo(
    () => ({ active: false }),
    [editor, key, schema, context?.key, source?.schemas],
  );

  useLayoutEffect(() => {
    lifetime.active = true;

    return (): void => {
      lifetime.active = false;
    };
  }, [lifetime]);

  if (!source) {
    return;
  }

  return createFields(source, owner, schema, (action) => {
    if (!lifetime.active) {
      return;
    }

    // A picker can finish before React commits a removal or schema reload.
    const project = editor.getSnapshot();
    if (project.schemas === source.schemas && project.findFields(owner)) {
      editor.execute(action, context);
    }
  });
};
