import { useContext, useLayoutEffect, useMemo } from 'react';
import { createFields, type Fields } from '../../../../../project/fields';
import type { FieldOwner } from '../../../../../project/fields/owner';
import type { WidgetSchema } from '../../../../../types/widget-schema';
import { CommandScopeContext } from '../../../../providers/command-provider/command-scope';
import { useEditor } from '../../../../hooks/use-editor';
import { useProject } from '../../../../hooks/use-project';

/** Bind actions to this mounted schema and the surrounding history scope. */
export function useFields(
  owner: FieldOwner,
  schema: WidgetSchema,
): Fields | undefined {
  const editor = useEditor();
  const history = useContext(CommandScopeContext) ?? editor;
  const key = JSON.stringify(owner);
  const lifetime = useMemo(() => ({ active: false }), [key, schema, history]);
  useLayoutEffect(() => {
    lifetime.active = true;
    return (): void => {
      lifetime.active = false;
    };
  }, [lifetime]);
  const source = useProject(
    (project) => project.findFields(owner),
    (a, b) =>
      a?.values === b?.values &&
      a?.overrides === b?.overrides &&
      a?.added === b?.added,
  );
  if (!source) {
    return;
  }
  return createFields(source, owner, schema, (action) => {
    if (lifetime.active) {
      history.execute(action);
    }
  });
}
