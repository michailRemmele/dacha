import { useCallback, useContext, FC } from 'react';
import { useTranslation } from 'react-i18next';
import { FolderPlus } from '@gravity-ui/icons';

import { useStore } from '../../../../hooks';
import { InspectedEntityContext } from '../../../../providers';
import { Icon, IconButton } from '../../../../components';

import { FocusActionButton } from './components';

import * as styles from '../../explorer.module.css';

export const ActionBar: FC = () => {
  const { t } = useTranslation();
  const { editor } = useStore();

  const entity = useContext(InspectedEntityContext);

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
        id={
          entity?.kind === 'actor' && entity.ref.context.kind === 'scene'
            ? entity.ref.id
            : undefined
        }
      />
    </header>
  );
};
