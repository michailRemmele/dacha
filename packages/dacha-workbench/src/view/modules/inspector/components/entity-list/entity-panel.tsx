import type { ReactElement } from 'react';
import { useEditor } from '../../../../hooks';
import { useActor } from '../../hooks/use-actor';
import { canRemoveComponent } from '../../../../../project/actors/components/edit';
import { CollapsePanel } from '../collapse-panel';
import { EntityForm } from './entity-form';
import type { Entity, EntityType } from './types';

import * as styles from './entity-list.module.css';

export interface EntityPanelProps {
  entity: Entity;
  type: EntityType;
  expandExtra?: ReactElement | ReactElement[];
}

export const EntityPanel = ({
  entity,
  type,
  expandExtra,
}: EntityPanelProps): ReactElement | null => {
  const editor = useEditor();
  const inspected = useActor();
  const actor = type === 'component' ? inspected : undefined;
  if (type === 'component' && !actor) {
    return null;
  }

  const { name } = entity.data;
  const handleDelete = (): void =>
    editor.execute((project) => {
      if (!actor) {
        project.systems.remove(name);
      } else {
        project.actors(actor.context).components(actor.id).remove(name);
      }
    });
  const owner = actor
    ? { kind: 'component' as const, actor, name }
    : { kind: 'system' as const, name };

  return (
    <CollapsePanel
      className={!entity.data.schema ? styles.noSchema : undefined}
      title={entity.label}
      icon={entity.data.schema?.icon}
      onDelete={handleDelete}
      expandExtra={expandExtra}
      deletable={type === 'system' || canRemoveComponent(name)}
      persistKey={`${type}:${entity.data.name}`}
      dataTestId={`entity-panel-${entity.label}`}
    >
      <EntityForm {...entity} owner={owner} />
    </CollapsePanel>
  );
};
