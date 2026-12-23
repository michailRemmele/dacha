import { useContext, type FC } from 'react';

import { FieldRow } from '../field-row';
import type { LabelledProps } from '../labelled';
import { WidgetFieldContext } from './widget-field-context';

export const WidgetFieldRow: FC<LabelledProps> = (props) => {
  const { field } = useContext(WidgetFieldContext);

  return (
    <FieldRow
      {...props}
      onRevert={field?.isOverridden ? field.revert : undefined}
    />
  );
};
