import { useContext, type FC } from 'react';
import { useTranslation } from 'react-i18next';
import type { StateConfig } from 'dacha/animation';

import { useAnimationValue } from '../../hooks';
import { AnimationEditorContext } from '../../providers';

import { List } from './list';
import { ListActionBar } from '../list-action-bar';

interface TransitionListProps {
  className?: string;
}

export const TransitionList: FC<TransitionListProps> = ({ className = '' }) => {
  const { t } = useTranslation();
  const { inspectedEntity } = useContext(AnimationEditorContext);
  const statePath = inspectedEntity?.statePath;
  const state = useAnimationValue(statePath) as StateConfig | undefined;
  const transitionsPath = statePath?.concat('transitions');

  return (
    <div className={className}>
      <ListActionBar
        section="transitions"
        path={transitionsPath}
        title={t('assets.animation.editor.transition.add.button.title')}
      />
      {state && statePath && <List state={state} statePath={statePath} />}
    </div>
  );
};
