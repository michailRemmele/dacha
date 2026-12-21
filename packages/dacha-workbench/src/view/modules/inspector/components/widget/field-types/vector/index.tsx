import { useContext, type FC } from 'react';

import type { VectorInputProps } from '../../../../../../../types/inputs';
import { FieldRow } from '../../../field/field-row';
import { VectorInput } from '../../../vector-input';
import { WidgetFieldContext } from '../../widget-field-context';

export const VectorField: FC<VectorInputProps & { label: string }> = ({
  label,
  ...props
}) => {
  const { initialValue } = useContext(WidgetFieldContext);

  return (
    <FieldRow label={label}>
      <VectorInput
        {...props}
        initialValue={initialValue as VectorInputProps['initialValue']}
      />
    </FieldRow>
  );
};
