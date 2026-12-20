import type { FC } from 'react';
import { useContext } from 'react';

import { useListActions } from '../../animation';

import { AnimationEditorContext } from '../../providers';
import { HotkeysSectionProvider } from '../../../../../../../../providers';
import { CHILDREN_FIELD_MAP } from '../../const';

import { getSelectedPaths } from './utils';
import { List } from './list';
import { ActionBar } from './action-bar';

const ROOT_PATH = ['states'];

interface StateListProps {
  className?: string;
}

export const StateList: FC<StateListProps> = ({ className = '' }) => {
  const { entitySelection } = useContext(AnimationEditorContext);

  const actions = useListActions();

  return (
    <HotkeysSectionProvider
      childrenFieldMap={CHILDREN_FIELD_MAP}
      rootPath={ROOT_PATH}
      selectedPaths={getSelectedPaths(entitySelection.paths)}
      {...actions}
    >
      <div className={className}>
        <ActionBar />
        <List onDrop={actions.onMoveTo} />
      </div>
    </HotkeysSectionProvider>
  );
};
