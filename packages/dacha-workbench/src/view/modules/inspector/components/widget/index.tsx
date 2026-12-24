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
