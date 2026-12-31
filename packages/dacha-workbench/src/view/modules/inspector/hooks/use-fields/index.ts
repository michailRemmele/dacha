import { useLayoutEffect, useMemo } from 'react';

import {
  createFields,
  type FieldForm,
  type Fields,
} from '../../../../../editor/widget-fields';
import type { FieldOwner } from '../../../../../project/fields/owner';
import { targetKey } from '../../../../../project/fields/target';
import type { WidgetSchema } from '../../../../../types/widget-schema';
import { useEditor } from '../../../../hooks/use-editor';
import { useProject } from '../../../../hooks/use-project';

/**
 * Bind a widget's schema to the owner's current values and undoable edits.
 * Callbacks expire when the binding changes or the widget unmounts.
 */
export const useFields = (
  owner: FieldOwner,
  schema: WidgetSchema,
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
  const form = useMemo<FieldForm>(
    () => ({}),
    [editor, key, schema, source?.schemas],
  );

  useLayoutEffect(() => {
    form.current = editor;
    return (): void => {
      form.current = undefined;
    };
  }, [editor, form]);

  if (source) {
    return createFields(source, owner, schema, form);
  }
};
