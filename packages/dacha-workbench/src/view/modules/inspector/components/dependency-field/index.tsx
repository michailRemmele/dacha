import type { FC } from 'react';
import { checkDependency } from '../../../../../schema/check-dependency';
import { InputField, type InputFieldProps } from '../input-field';

interface Props extends InputFieldProps {
  dependencyValue: string | number | boolean;
  current: unknown;
}

/** Visibility only. The schema controls changes to stored values. */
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
