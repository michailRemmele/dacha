import { useContext, type FC } from 'react';

import type { VectorInputProps } from '../../../../../../../types/inputs';
import { WidgetFieldRow } from '../../widget-field-row';
import { VectorInput } from '../../../vector-input';
import { WidgetFieldContext } from '../../widget-field-context';

export const VectorField: FC<VectorInputProps & { label: string }> = ({
  label,
  ...props
}) => {
  const { initialValue } = useContext(WidgetFieldContext);

  return (
    <WidgetFieldRow label={label}>
      <VectorInput
        {...props}
        initialValue={initialValue as VectorInputProps['initialValue']}
      />
    </WidgetFieldRow>
  );
};
