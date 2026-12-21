import { FC } from 'react';
import { useTranslation } from 'react-i18next';
import type { FieldType, FieldDependency } from 'dacha';

import { formatWidgetName } from '../../../../../utils/format-widget-name';
import type { Fields } from '../../../../../project/fields';
import { InputField } from '../input-field';
import { DependencyField } from '../dependency-field';
import { fieldTypes } from '../widget/field-types';
import { fieldValueValidators } from '../widget/field-value-validators';
import { WidgetFieldProvider } from '../widget/widget-field-context';

export interface FieldProps {
  name: string;
  fields: Fields;
  type?: FieldType | 'data';
  title?: string;
  dependency?: FieldDependency;
  initialValue?: unknown;
  context?: Record<string, unknown>;
  /** Custom controls draw their own labels and inline Revert actions. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component?: FC<any>;
  commit?: (value: unknown) => void;
  validate?: (value: unknown) => boolean;
  label?: string;
  [key: string]: unknown;
}

export const Field: FC<FieldProps> = ({
  name,
  fields,
  type,
  title,
  dependency,
  initialValue,
  deleteOnHide,
  context,
  component,
  validate,
  label,
  ...properties
}) => {
  const { t } = useTranslation();

  if (type === 'data') {
    return null;
  }

  const InputComponent =
    component ?? fieldTypes[type as FieldType] ?? fieldTypes.string;
  const validator = validate ?? (type ? fieldValueValidators[type] : void 0);
  const resolvedLabel = label ?? (title ? t(title) : formatWidgetName(name));

  const field = fields.get(name);
  const customCommit =
    properties.commit || properties.onChange || properties.onAccept || validate;
  const list = customCommit ? undefined : field;

  const props = {
    ...properties,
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
