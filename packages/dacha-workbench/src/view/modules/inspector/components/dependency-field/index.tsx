import type { FC } from 'react';
import { checkDependency } from '../../../../../schema/check-dependency';
import { InputField, type InputFieldProps } from '../input-field';

/** @inline */
interface Props extends InputFieldProps {
  /** Expected value. For two strings, this is a regular expression pattern. */
  dependencyValue: string | number | boolean;
  /** Current value of the field that controls visibility. */
  current: unknown;
}

/**
 * Show an {@link InputField} only when `current` matches `dependencyValue`.
 * The schema controls what happens to the stored value when the input hides.
 * Use {@link Field} to apply a dependency from the schema automatically.
 *
 * @example
 * Show a text input only while the toggle is on.
 * ```tsx
 * import React from 'react';
 * import {
 *   DependencyField, Field, TextInput, type WidgetProps,
 * } from 'dacha-workbench';
 *
 * const Caption = ({ fields }: WidgetProps) => (
 *   <>
 *     <Field name="showCaption" type="boolean" fields={fields} />
 *     <DependencyField
 *       current={fields.get('showCaption').value}
 *       dependencyValue={true}
 *       field={fields.get('caption')}
 *       component={TextInput}
 *       aria-label="Caption"
 *     />
 *   </>
 * );
 * ```
 *
 * @function
 * @category Fields & Project
 */
export const DependencyField: FC<Props> = ({
  current,
  dependencyValue,
  ...props
}) => {
  if (!checkDependency(current, dependencyValue)) {
    return null;
  }
  return <InputField {...props} />;
};
