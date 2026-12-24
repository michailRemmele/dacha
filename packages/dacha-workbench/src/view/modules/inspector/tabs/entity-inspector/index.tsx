import { useContext, ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { Typography } from 'antd';
import { Copy } from '@gravity-ui/icons';

import { Icon, IconButton } from '../../../../components';
import { InspectedEntityContext } from '../../../../providers';
import { getRefKey } from '../../../../../project/selection/references';
import { forms } from '../../forms';

import * as styles from './entity-inspector.module.css';

export const EntityInspector = (): ReactElement | null => {
  const { t } = useTranslation();
  const ref = useContext(InspectedEntityContext);
  let type = ref?.kind;
  if (ref?.kind === 'actor' && ref.ref.context.kind === 'template') {
    type = 'template';
  }

  const FormComponent = type ? forms[type] : null;

  if (!FormComponent || !ref) {
    return null;
  }

  const id = ref.kind === 'actor' ? ref.ref.id : ref.id;
  return (
    <>
      <header className={styles.header}>
        <Typography.Text strong>
          {t(`inspector.entityInspector.${type as string}.title`)}
        </Typography.Text>
        <IconButton
          icon={<Icon icon={<Copy />} />}
          onClick={() => void navigator.clipboard.writeText(id)}
          title={t('inspector.entityInspector.copyIdButton.title')}
        />
      </header>
      <FormComponent id={id} key={getRefKey(ref)} />
    </>
  );
};
