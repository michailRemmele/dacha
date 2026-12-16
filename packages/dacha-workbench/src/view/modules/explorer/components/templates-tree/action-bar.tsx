import { useCallback, FC } from 'react';
import { useTranslation } from 'react-i18next';
import { FilePlus } from '@gravity-ui/icons';

import { useStore } from '../../../../hooks';
import { Icon, IconButton } from '../../../../components';

import * as styles from '../../explorer.module.css';

export const ActionBar: FC = () => {
  const { t } = useTranslation();
  const { editor } = useStore();

  const handleAdd = useCallback(
    () =>
      editor.execute((draft) => {
        draft.templates.create(
          t('explorer.templates.actionBar.template.new.title'),
        );
      }),
    [editor, t],
  );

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
