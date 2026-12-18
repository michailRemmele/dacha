import { useContext, FC } from 'react';

import { useListActions, useAnimationValue } from '../../animation';

import { getStatePath } from '../../utils/paths';
import { HotkeysSectionProvider } from '../../../../../../../../providers';
import { CHILDREN_FIELD_MAP } from '../../const';
import { AnimationEditorContext } from '../../providers';

import { getSelectedPaths } from './utils';
import { List } from './list';
import { ActionBar } from './action-bar';

const ROOT_PATH = 'transitions';

interface TransitionListProps {
  className?: string;
}

export const TransitionList: FC<TransitionListProps> = ({ className = '' }) => {
  const { entitySelection, inspectedEntity } = useContext(
    AnimationEditorContext,
  );
  const statePath = inspectedEntity
    ? getStatePath(inspectedEntity.path)
    : undefined;
  const state = useAnimationValue(statePath);
  const actions = useListActions();

  return (
    <HotkeysSectionProvider
      childrenFieldMap={CHILDREN_FIELD_MAP}
      rootPath={statePath?.concat(ROOT_PATH)}
      selectedPaths={getSelectedPaths(entitySelection.paths)}
      {...actions}
    >
      <div className={className}>
        <ActionBar />
        {!!state && <List />}
      </div>
    </HotkeysSectionProvider>
  );
};
