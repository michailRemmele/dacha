import { useContext, type FC } from 'react';

import { FieldRow } from '../field-row';
import type { LabelledProps } from '../labelled';
import { WidgetFieldContext } from './widget-field-context';

export const WidgetFieldRow: FC<LabelledProps> = (props) => {
  const { field, description, descriptionId } = useContext(WidgetFieldContext);

  return (
    <FieldRow
      {...props}
      description={description}
      descriptionId={descriptionId}
      onRevert={field?.isOverridden ? field.revert : undefined}
    />
  );
};
