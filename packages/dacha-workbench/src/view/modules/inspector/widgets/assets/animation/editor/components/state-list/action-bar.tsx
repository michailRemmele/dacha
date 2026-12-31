import { useCallback, useContext, type FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, CirclePlus, CircleChevronRight } from '@gravity-ui/icons';
import type { StateConfig } from 'dacha/animation';

import { Icon, IconButton } from '../../../../../../../../components';
import { useAnimationValue } from '../../hooks';
import { addEntry, setInitialState } from '../../entries';

import * as editorStyles from '../../editor.module.css';
import { HotkeysBar } from '../hotkeys-bar';
import { AnimationEditorContext } from '../../providers';

export const ActionBar: FC = () => {
  const { t } = useTranslation();
  const { fields, inspectedEntity } = useContext(AnimationEditorContext);

  const statePath = inspectedEntity?.statePath;

  const selectedStateConfig = useAnimationValue(statePath) as
    StateConfig | undefined;

  const handleAddSubstate = useCallback(() => {
    if (statePath) {
      addEntry(fields, statePath.concat('substates'), t);
    }
  }, [fields, statePath, t]);

  const handleAddState = useCallback(() => {
    addEntry(fields, ['states'], t);
  }, [fields, t]);

  const handleInitialSet = useCallback(() => {
    if (statePath) {
      setInitialState(fields, statePath);
    }
  }, [fields, statePath]);

  return (
    <header className={editorStyles.actionBar}>
      <IconButton
        icon={<Icon icon={<Plus />} />}
        onClick={handleAddState}
        title={t('assets.animation.editor.state.add.button.title')}
      />
      <IconButton
        icon={<Icon icon={<CirclePlus />} />}
        onClick={handleAddSubstate}
        title={t('assets.animation.editor.substate.add.button.title')}
        disabled={
          (inspectedEntity?.type !== 'state' ||
            selectedStateConfig?.type !== 'group') &&
          inspectedEntity?.type !== 'substate'
        }
      />
      <IconButton
        icon={<Icon icon={<CircleChevronRight />} />}
        onClick={handleInitialSet}
        title={t('assets.animation.editor.state.setInitial.button.title')}
        disabled={inspectedEntity?.type !== 'state'}
      />

      <div className={editorStyles.actionDivider} />

      <HotkeysBar section="states" />
    </header>
  );
};
