import type { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRotateLeft, Minus } from '@gravity-ui/icons';

import { cx } from '../../../../../utils/cx';
import { Icon, IconButton } from '../../../../components';
import type { ActorRef } from '../../../../../project';
import { useEditor } from '../../../../hooks';
import { PanelHeader } from '../panel-header';
import type { Entity } from './types';

import * as inspectorStyles from '../../inspector.module.css';
import * as styles from './entity-list.module.css';

interface RemovedComponentProps {
  actor: ActorRef;
  entity: Entity;
}

export const RemovedComponent: FC<RemovedComponentProps> = ({
  actor,
  entity,
}) => {
  const { t } = useTranslation();
  const editor = useEditor();
  const restore = t('inspector.restore', { title: entity.label });

  const handleRestore = (): void =>
    editor.execute((project) => {
      project.actors(actor.context).components(actor.id).restore(entity.id);
    });

  return (
    <div className={cx(inspectorStyles.panel, styles.removed)}>
      <Icon icon={<Minus />} />
      <PanelHeader
        title={entity.label}
        icon={entity.data.schema?.icon}
        status="removed"
      />
      <IconButton
        className={styles.restore}
        aria-label={restore}
        title={restore}
        icon={<Icon icon={<ArrowRotateLeft />} />}
        onClick={handleRestore}
      />
    </div>
  );
};
