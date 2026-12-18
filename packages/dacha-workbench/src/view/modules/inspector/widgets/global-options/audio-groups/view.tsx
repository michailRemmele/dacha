import { useCallback, FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from 'antd';
import { uuid } from '../../../../../../utils/uuid';

import type { WidgetProps } from '../../../../../../types/widget-schema';

import { NewItemTracker } from '../../../components/new-item-tracker';
import { getUniqueName } from '../../../../../../utils/get-unique-name';
import type { AudioGroup } from './types';

import * as styles from './audio-groups.module.css';
import { AudioGroup as AudioGroupPanel } from './audio-group';

export const AudioGroupsWidget: FC<WidgetProps> = ({ fields }) => {
  const { t } = useTranslation();
  const list = fields.get('groups');

  const groups = fields.values.groups as readonly AudioGroup[] | undefined;

  const handleAddNewGroup = useCallback(() => {
    if (!groups) {
      return;
    }

    list.append({ id: uuid(), name: getUniqueName('bus', groups), volume: 1 });
  }, [list, groups]);

  return (
    <>
      <div className={styles.groups}>
        <NewItemTracker>
          {groups?.map(({ id, name }) => (
            <AudioGroupPanel list={list} key={id} id={id} name={name} />
          ))}
        </NewItemTracker>
      </div>
      <Button className={styles.button} onClick={handleAddNewGroup}>
        {t('globalOptions.audioGroups.addNew.title')}
      </Button>
    </>
  );
};
