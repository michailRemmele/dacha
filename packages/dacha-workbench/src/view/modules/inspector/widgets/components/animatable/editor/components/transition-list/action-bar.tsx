import { useCallback, useContext, useMemo, FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus } from '@gravity-ui/icons';

import { addEntry } from '../../entries';

import { getStatePath } from '../../utils/paths';
import * as editorStyles from '../../editor.module.css';
import {
  HotkeysBar,
  Icon,
  IconButton,
} from '../../../../../../../../components';
import { AnimationEditorContext } from '../../providers';

export const ActionBar: FC = () => {
  const { t } = useTranslation();
  const { fields, inspectedEntity } = useContext(AnimationEditorContext);

  const statePath = inspectedEntity
    ? getStatePath(inspectedEntity.path)
    : undefined;

  const transitionsPath = useMemo(
    () => statePath && statePath.concat('transitions'),
    [statePath],
  );

  const handleAdd = useCallback(() => {
    addEntry(fields, transitionsPath as string[]);
  }, [fields, transitionsPath]);

  return (
    <header className={editorStyles.actionBar}>
      <IconButton
        icon={<Icon icon={<Plus />} />}
        onClick={handleAdd}
        title={t('components.animatable.editor.transition.add.button.title')}
        disabled={statePath === undefined}
      />

      <div className={editorStyles.actionDivider} />

      <HotkeysBar />
    </header>
  );
};
