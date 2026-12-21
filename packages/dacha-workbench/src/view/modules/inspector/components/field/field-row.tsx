import { useContext, type FC } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRotateLeft } from '@gravity-ui/icons';

import { IconButton } from '../../../../components/icon-button';
import { NAMESPACE_EDITOR } from '../../../../providers/schemas-provider/consts';
import { Labelled, type LabelledProps } from '../labelled';
import { WidgetFieldContext } from '../widget/widget-field-context';

export const FieldRow: FC<LabelledProps> = (props) => {
  const { t } = useTranslation(NAMESPACE_EDITOR);
  const { field } = useContext(WidgetFieldContext);

  if (!field?.isOverridden) {
    return <Labelled {...props} />;
  }

  const title = t('inspector.revert', { label: props.label });
  const action = (
    <IconButton
      aria-label={title}
      title={title}
      icon={<ArrowRotateLeft />}
      onClick={field.revert}
    />
  );

  return <Labelled {...props} highlighted action={action} />;
};
