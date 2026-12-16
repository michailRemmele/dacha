import { useContext, ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { Typography } from 'antd';
import { Copy } from '@gravity-ui/icons';

import { Icon, IconButton } from '../../../../components';
import { InspectedEntityContext } from '../../../../providers';
import { useConfig } from '../../../../hooks';
import { forms } from '../../forms';

import * as styles from './entity-inspector.module.css';

export const EntityInspector = ({
  path,
}: {
  path?: string[];
}): ReactElement | null => {
  const { t } = useTranslation();
  const ref = useContext(InspectedEntityContext);
  let type = ref?.kind;
  if (ref?.kind === 'actor' && ref.ref.context.kind === 'template') {
    type = 'template';
  }

  const entity = useConfig(path) as { id: string } | undefined;
  const FormComponent = type ? forms[type] : null;

  if (!FormComponent || !path || !entity) {
    return null;
  }

  return (
    <>
      <header className={styles.header}>
        <Typography.Text strong>
          {t(`inspector.entityInspector.${type as string}.title`)}
        </Typography.Text>
        <IconButton
          icon={<Icon icon={<Copy />} />}
          onClick={() => void navigator.clipboard.writeText(entity.id)}
          title={t('inspector.entityInspector.copyIdButton.title')}
        />
      </header>
      <FormComponent id={entity.id} path={path} />
    </>
  );
};
