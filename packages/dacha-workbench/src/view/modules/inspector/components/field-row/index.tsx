import type { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRotateLeft } from '@gravity-ui/icons';

import { IconButton } from '../../../../components/icon-button';
import { NAMESPACE_EDITOR } from '../../../../providers/schemas-provider/consts';
import { Labelled, type LabelledProps } from '../labelled';

interface FieldRowProps extends LabelledProps {
  description?: string;
  descriptionId?: string;
  onRevert?: () => void;
}

export const FieldRow: FC<FieldRowProps> = ({
  descriptionId,
  description,
  onRevert,
  ...props
}) => {
  const { t } = useTranslation(NAMESPACE_EDITOR);

  let action;
  if (onRevert) {
    const title = t('inspector.revert', { label: props.label });
    action = (
      <IconButton
        aria-label={title}
        title={title}
        icon={<ArrowRotateLeft />}
        onClick={onRevert}
      />
    );
  }

  return (
    <>
      <Labelled
        {...props}
        description={description}
        highlighted={!!onRevert}
        action={action}
      />
      {description && (
        <span hidden id={descriptionId}>
          {description}
        </span>
      )}
    </>
  );
};
