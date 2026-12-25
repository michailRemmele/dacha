import { useCallback, useContext, FC } from 'react';
import { Plus } from '@gravity-ui/icons';

import { addEntry } from '../entries';

import * as editorStyles from '../editor.module.css';
import { HotkeysBar } from './hotkeys-bar';
import { Icon, IconButton } from '../../../../../../../components';
import { AnimationEditorContext } from '../providers';

interface Props {
  section: 'frames' | 'transitions';
  path?: string[];
  title: string;
}

export const ListActionBar: FC<Props> = ({ path, title, section }) => {
  const { fields } = useContext(AnimationEditorContext);

  const handleAdd = useCallback(() => {
    if (path) {
      addEntry(fields, path);
    }
  }, [fields, path]);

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
