import { useCallback, useContext, useMemo, FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, CirclePlus, CircleChevronRight } from '@gravity-ui/icons';
import type { Animation } from 'dacha';

import { useAnimationValue } from '../../animation';
import { addEntry, setInitialState } from '../../entries';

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

  const substatesPath = useMemo(
    () => statePath && statePath.concat('substates'),
    [statePath],
  );

  const selectedStateConfig = useAnimationValue(statePath) as
    Animation.StateConfig | undefined;

  const handleAddSubstate = useCallback(() => {
    addEntry(fields, substatesPath as string[]);
  }, [fields, substatesPath]);

  const handleAddState = useCallback(() => {
    addEntry(fields, ['states']);
  }, [fields]);

  const handleInitialSet = useCallback(() => {
    setInitialState(fields, statePath as string[]);
  }, [fields, statePath]);

  return (
    <header className={editorStyles.actionBar}>
      <IconButton
        icon={<Icon icon={<Plus />} />}
        onClick={handleAddState}
        title={t('components.animatable.editor.state.add.button.title')}
      />
      <IconButton
        icon={<Icon icon={<CirclePlus />} />}
        onClick={handleAddSubstate}
        title={t('components.animatable.editor.substate.add.button.title')}
        disabled={
          (inspectedEntity?.type !== 'state' ||
            selectedStateConfig?.type !== 'group') &&
          inspectedEntity?.type !== 'substate'
        }
      />
      <IconButton
        icon={<Icon icon={<CircleChevronRight />} />}
        onClick={handleInitialSet}
        title={t('components.animatable.editor.state.setInitial.button.title')}
        disabled={inspectedEntity?.type !== 'state'}
      />

      <div className={editorStyles.actionDivider} />

      <HotkeysBar />
    </header>
  );
};
