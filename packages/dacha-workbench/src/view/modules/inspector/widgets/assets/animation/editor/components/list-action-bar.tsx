import { useCallback, useContext, type FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus } from '@gravity-ui/icons';

import { Icon, IconButton } from '../../../../../../../components';
import { addEntry } from '../entries';

import * as editorStyles from '../editor.module.css';
import { HotkeysBar } from './hotkeys-bar';
import { AnimationEditorContext } from '../providers';

interface Props {
  section: 'frames' | 'transitions';
  path?: string[];
  title: string;
}

export const ListActionBar: FC<Props> = ({ path, title, section }) => {
  const { t } = useTranslation();
  const { fields } = useContext(AnimationEditorContext);

  const handleAdd = useCallback(() => {
    if (path) {
      addEntry(fields, path, t);
    }
  }, [fields, path, t]);

  return (
    <header className={editorStyles.actionBar}>
      <IconButton
        icon={<Icon icon={<Plus />} />}
        onClick={handleAdd}
        title={title}
        disabled={path === undefined}
      />

      <div className={editorStyles.actionDivider} />

      <HotkeysBar section={section} />
    </header>
  );
};
