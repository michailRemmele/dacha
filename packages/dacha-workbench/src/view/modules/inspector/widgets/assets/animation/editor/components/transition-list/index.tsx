import { useContext, FC } from 'react';
import { useTranslation } from 'react-i18next';

import type { StateConfig } from 'dacha/animation';
import { useListActions, useAnimationValue } from '../../animation';

import { HotkeysSectionProvider } from '../../../../../../../../providers';
import { CHILDREN_FIELD_MAP } from '../../const';
import { AnimationEditorContext } from '../../providers';

import { getSelectedPaths } from './utils';
import { List } from './list';
import { ListActionBar } from '../list-action-bar';

interface TransitionListProps {
  className?: string;
}

export const TransitionList: FC<TransitionListProps> = ({ className = '' }) => {
  const { t } = useTranslation();
  const { entitySelection, inspectedEntity } = useContext(
    AnimationEditorContext,
  );
  const statePath = inspectedEntity?.statePath;
  const state = useAnimationValue(statePath) as StateConfig | undefined;
  const transitionsPath = statePath?.concat('transitions');
  const actions = useListActions();

  return (
    <HotkeysSectionProvider
      childrenFieldMap={CHILDREN_FIELD_MAP}
      rootPath={transitionsPath}
      selectedPaths={getSelectedPaths(entitySelection.paths)}
      {...actions}
    >
      <div className={className}>
        <ListActionBar
          path={transitionsPath}
          title={t('assets.animation.editor.transition.add.button.title')}
        />
        {state && statePath && <List state={state} statePath={statePath} />}
      </div>
    </HotkeysSectionProvider>
  );
};
