import { useId, type FC } from 'react';
import type { FieldType, FieldDependency } from 'dacha';

import { formatWidgetName } from '../../../../../utils/format-widget-name';
import type { Fields } from '../../../../../editor/widget-fields';
import { InputField } from '../input-field';
import { DependencyField } from '../dependency-field';
import { fieldTypes } from '../widget/field-types';
import { fieldValueValidators } from '../widget/field-value-validators';
import { WidgetFieldProvider } from '../widget/widget-field-context';

export interface FieldProps {
  name: string;
  fields: Fields;
  type?: FieldType | 'data';
  /** Plain text for the standard field tooltip. */
  description?: string;
  dependency?: FieldDependency;
  initialValue?: unknown;
  context?: Record<string, unknown>;
  /** Custom controls draw their own labels and inline Revert actions. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component?: FC<any>;
  commit?: (value: unknown) => void;
  validate?: (value: unknown) => boolean;
  /** Display this label in a custom widget. Overrides still uses the field name. */
  label?: string;
  'aria-describedby'?: string;
  [key: string]: unknown;
}

// The open props for custom inputs would otherwise accept the old field title.
export const Field: FC<FieldProps & { title?: never }> = ({
  name,
  fields,
  type,
  title,
  description,
  dependency,
  initialValue,
  deleteOnHide,
  context,
  component,
  validate,
  label,
  'aria-describedby': describedBy,
  ...properties
}) => {
  const descriptionId = useId();

  if (type === 'data') {
    return null;
  }

  const InputComponent =
    component ?? fieldTypes[type as FieldType] ?? fieldTypes.string;
  const validator = validate ?? (type ? fieldValueValidators[type] : void 0);
  const resolvedLabel = label ?? formatWidgetName(name);
  const help = component ? undefined : description?.trim();

  const field = fields.get(name);
  const customCommit =
    properties.commit || properties.onChange || properties.onAccept || validate;
  const list = customCommit ? undefined : field;

  const props = {
    ...properties,
    'aria-describedby': help
      ? [describedBy, descriptionId].filter(Boolean).join(' ')
      : describedBy,
    field,
    label: resolvedLabel,
    component: InputComponent,
    validate: validator,
  };
  return (
    <WidgetFieldProvider
      value={{
        fields,
        field,
        name,
        description: help,
        descriptionId,
        initialValue,
        list,
        data: context ?? fields.context,
      }}
    >
      {dependency ? (
        <DependencyField
          {...props}
          current={fields.get(dependency.name).value}
          dependencyValue={dependency.value}
        />
      ) : (
        <InputField {...props} />
      )}
    </WidgetFieldProvider>
  );
};
