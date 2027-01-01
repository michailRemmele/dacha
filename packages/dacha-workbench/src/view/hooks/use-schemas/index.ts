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
 * @example
 * Draw the options for a single `shader` script field. Use the shader's
 * custom view when it has one. Otherwise, draw the standard {@link Widget}.
 * ```tsx
 * import React from 'react';
 * import { useSchemas, Widget, type WidgetProps } from 'dacha-workbench';
 *
 * const ShaderOptions = ({ fields }: WidgetProps) => {
 *   const shaders = useSchemas('shader');
 *   const field = fields.get('shader');
 *   const selected = field.value as { name: string } | null;
 *   const schema = selected && shaders[selected.name];
 *   if (!schema) {
 *     return null;
 *   }
 *
 *   const View = schema.view ?? Widget;
 *   return <View fields={field.script(schema)} />;
 * };
 * ```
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
