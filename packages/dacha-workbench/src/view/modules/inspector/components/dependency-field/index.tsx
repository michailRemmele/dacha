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
