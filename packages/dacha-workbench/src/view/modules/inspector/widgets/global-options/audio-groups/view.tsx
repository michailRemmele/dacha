import { useCallback, FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from 'antd';
import { uuid } from '../../../../../../utils/uuid';

import type { WidgetProps } from '../../../../../../types/widget-schema';
import { useProject, useStore } from '../../../../../hooks';
import { NewItemTracker } from '../../../components/new-item-tracker';
import { getUniqueName } from '../../../../../../utils/get-unique-name';
import type { AudioGroup } from './types';

import * as styles from './audio-groups.module.css';
import { AudioGroup as AudioGroupPanel } from './audio-group';

export const AudioGroupsWidget: FC<WidgetProps> = () => {
  const { t } = useTranslation();
  const { editor } = useStore();

  const groups = useProject(
    (project) => project.settings.find('audioGroups')?.options.groups,
  ) as readonly AudioGroup[] | undefined;

  const handleAddNewGroup = useCallback(() => {
    if (!groups) {
      return;
    }

    editor.execute((project) =>
      project.settings.update('audioGroups', {
        groups: [
          ...groups,
          { id: uuid(), name: getUniqueName('bus', groups), volume: 1 },
        ],
      }),
    );
  }, [editor, groups]);

  return (
    <>
      <div className={styles.groups}>
        <NewItemTracker>
          {groups?.map(({ id, name }) => (
            <AudioGroupPanel key={id} id={id} name={name} />
          ))}
        </NewItemTracker>
      </div>
      <Button className={styles.button} onClick={handleAddNewGroup}>
        {t('globalOptions.audioGroups.addNew.title')}
      </Button>
    </>
  );
};
