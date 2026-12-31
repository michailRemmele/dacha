import { useContext, useMemo } from 'react';
import type { SchemaKind } from 'dacha';

import { SchemasContext } from '../../providers';
import { SCHEMA_GROUPS } from '../../../schema/project-schemas';
import type { WidgetSchema } from '../../../types/widget-schema';

/**
 * Look up schemas by registered name in a widget or editor. Choose one
 * kind, such as `behavior` or `shader`. The lookup updates when Workbench
 * replaces that group. Check for a missing name before using its schema.
 *
 * @category Fields & Project
 */
export const useSchemas = (kind: SchemaKind): Record<string, WidgetSchema> => {
  const entries = useContext(SchemasContext)[SCHEMA_GROUPS[kind]];
  return useMemo(
    () =>
      Object.fromEntries(entries.map((entry) => [entry.name, entry.schema])),
    [entries],
  );
};
