import { useId, type FC } from 'react';
import type { FieldType, FieldDependency } from 'dacha';

import { formatWidgetName } from '../../../../../utils/format-widget-name';
import type { Fields } from '../../../../../editor/widget-fields';
import { InputField } from '../input-field';
import { DependencyField } from '../dependency-field';
import { fieldTypes } from '../widget/field-types';
import { fieldValueValidators } from '../widget/field-value-validators';
import { WidgetFieldProvider } from '../widget/widget-field-context';

/** @inline */
export interface FieldProps {
  /** The field name in the form. It also identifies the override on a template instance. */
  name: string;
  /** Pass the same form you used to look up the field. */
  fields: Fields;
  /** Choose a standard input. Defaults to a text input. A `data` field renders nothing. */
  type?: FieldType | 'data';
  /** Plain text for the standard field tooltip. */
  description?: string;
  /** Show the input only when another field matches this condition. */
  dependency?: FieldDependency;
  /** Starting value for controls that need one, such as a vector with a missing axis. */
  initialValue?: unknown;
  /** Extra data for the input. Defaults to `fields.context`. */
  context?: Record<string, unknown>;
  /** Supply a custom control with its own label and Revert action. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component?: FC<any>;
  /** Handle an accepted change yourself. By default the input writes to the field. */
  commit?: (value: unknown) => void;
  /** Return false to discard the draft. Replaces the standard check for this field type. */
  validate?: (value: unknown) => boolean;
  /** Replace the label generated from the field name. */
  label?: string;
  /** IDs of elements that describe the input to screen readers. */
  'aria-describedby'?: string;
  [key: string]: unknown;
}

/**
 * Draw one input from the form's schema. Spread the field definition to keep
 * its type, options and visibility rules. Pass `fields` to read and edit its value.
 * Use {@link Widget} to draw the whole form.
 *
 * @example
 * ```tsx
 * import React from 'react';
 * import { Field, type WidgetProps } from 'dacha-workbench';
 *
 * const WeaponWidget = ({ fields }: WidgetProps) => {
 *   const damage = fields.schema.find((field) => field.name === 'damage');
 *   return damage && (
 *     <Field {...damage} fields={fields} label="Damage per shot" />
 *   );
 * };
 * ```
 *
 * @function
 * @category Fields & Project
 */
export const Field: FC<FieldProps & { title?: never }> = ({
  name,
  fields,
  type,
  // The open props for custom inputs would otherwise accept the old field title.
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
