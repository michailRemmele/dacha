import { useCallback, useContext, FC } from 'react';
import { useTranslation } from 'react-i18next';
import { FolderPlus } from '@gravity-ui/icons';

import * as styles from '../../explorer.module.css';
import { useCommander } from '../../../../hooks';
import { addScene } from '../../../../commands/scenes';
import { InspectedEntityContext } from '../../../../providers';
import { Icon, IconButton } from '../../../../components';

import { FocusActionButton } from './components';

export const ActionBar: FC = () => {
  const { t } = useTranslation();
  const { dispatch } = useCommander();

  const { path: inspectedEntityPath, type } = useContext(
    InspectedEntityContext,
  );

  const handleAddScene = useCallback(() => {
    dispatch(addScene());
  }, [dispatch]);

  return (
    <header className={styles.actionBar}>
      <IconButton
        icon={<Icon icon={<FolderPlus />} />}
        onClick={handleAddScene}
        title={t('explorer.scenes.actionBar.addScene.button.title')}
      />

      <div className={styles.actionDivider} />

      <FocusActionButton
        path={type === 'actor' ? inspectedEntityPath : undefined}
      />
    </header>
  );
};
