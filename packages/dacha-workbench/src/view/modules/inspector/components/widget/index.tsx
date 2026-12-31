import type { FC, ReactElement } from 'react';
import type { Field as FieldSchema } from 'dacha';

import type { WidgetProps } from '../../../../../types/widget-schema';
import { formatWidgetName } from '../../../../../utils/format-widget-name';

import { Field } from '../field';
import { Section } from '../section';
import { groupFields } from './group-fields';

const renderField = (
  field: FieldSchema,
  key: string,
  fields: WidgetProps['fields'],
  context?: Record<string, unknown>,
): ReactElement => {
  const { section, ...fieldProps } = field;

  return <Field key={key} {...fieldProps} fields={fields} context={context} />;
};

/**
 * Draw the standard inputs and sections from the form's schema.
 * Use {@link Field} for a single input or {@link FieldRow} for your own control.
 *
 * @example
 * ```tsx
 * import React from 'react';
 * import { Widget, type WidgetProps } from 'dacha-workbench';
 *
 * const WeaponWidget = ({ fields }: WidgetProps) => (
 *   <Widget fields={fields} />
 * );
 * ```
 *
 * @function
 * @expandType WidgetProps
 * @category Widgets & Editors
 */
export const Widget: FC<WidgetProps> = ({ fields }) => (
  <div>
    {groupFields(fields.schema).map((item, index) => {
      if (item.kind === 'field') {
        return renderField(
          item.field,
          `${index}-${item.field.name}`,
          fields,
          fields.context,
        );
      }

      return (
        <Section
          key={`${index}-${item.section}`}
          title={formatWidgetName(item.section)}
          defaultOpen={fields.sections?.[item.section]?.defaultOpen}
        >
          {item.fields.map((field, fieldIndex) =>
            renderField(
              field,
              `${fieldIndex}-${field.name}`,
              fields,
              fields.context,
            ),
          )}
        </Section>
      );
    })}
  </div>
);
