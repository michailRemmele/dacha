import { useCallback, FC } from 'react';
import { useTranslation } from 'react-i18next';
import { FilePlus } from '@gravity-ui/icons';

import * as styles from '../../explorer.module.css';
import { useCommander } from '../../../../hooks';
import { addTemplate } from '../../../../commands/templates';
import { Icon, IconButton } from '../../../../components';

export const ActionBar: FC = () => {
  const { t } = useTranslation();
  const { dispatch } = useCommander();

  const handleAdd = useCallback(() => dispatch(addTemplate()), [dispatch]);

  return (
    <header className={styles.actionBar}>
      <IconButton
        icon={<Icon icon={<FilePlus />} />}
        onClick={handleAdd}
        title={t('explorer.templates.actionBar.addTemplate.button.title')}
      />
    </header>
  );
};
