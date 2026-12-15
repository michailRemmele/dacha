import { useCallback, useContext, FC } from 'react';
import { useTranslation } from 'react-i18next';
import { FolderPlus } from '@gravity-ui/icons';

import * as styles from '../../explorer.module.css';
import { useStore } from '../../../../hooks';
import { InspectedEntityContext } from '../../../../providers';
import { Icon, IconButton } from '../../../../components';

import { FocusActionButton } from './components';

export const ActionBar: FC = () => {
  const { t } = useTranslation();
  const { editor } = useStore();

  const { path: inspectedEntityPath, type } = useContext(
    InspectedEntityContext,
  );

  const handleAddScene = useCallback(() => {
    editor.execute((project) =>
      project.scenes.create(t('explorer.scenes.actionBar.scene.new.title')),
    );
  }, [editor, t]);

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
