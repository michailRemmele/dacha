import type { ReactElement } from 'react';
import type { MenuProps } from 'antd';
import { useTranslation } from 'react-i18next';

import { canRemoveComponent } from '../../../../../project/actors/components/edit';
import { useEditor } from '../../../../hooks';
import { useFields } from '../../hooks/use-fields';
import { CollapsePanel } from '../collapse-panel';
import { getOverrideItems } from './override-items';
import { EntityForm } from './entity-form';
import type { Entity, EntityTarget } from './types';

import * as styles from './entity-list.module.css';

const emptySchema = {};

export interface EntityPanelProps {
  entity: Entity;
  target: EntityTarget;
  expandExtra?: ReactElement | ReactElement[];
}

export const EntityPanel = ({
  entity,
  target,
  expandExtra,
}: EntityPanelProps): ReactElement | null => {
  const editor = useEditor();
  const { t } = useTranslation();
  const { id: name, data } = entity;
  const schema = data?.schema;

  const fields = useFields({ ...target, name }, schema ?? emptySchema);

  if (!fields) {
    return null;
  }

  const handleDelete = (): void =>
    editor.execute((project) => {
      if (target.kind === 'system') {
        project.systems.remove(name);
      } else {
        const { actor } = target;
        project.actors(actor.context).components(actor.id).remove(name);
      }
    });

  const getMenuItems = (): MenuProps['items'] =>
    getOverrideItems(fields, t, data?.namespace);

  return (
    <CollapsePanel
      getMenuItems={fields.overridden.length ? getMenuItems : undefined}
      className={!schema ? styles.noSchema : undefined}
      title={entity.label}
      icon={schema?.icon}
      added={fields.isAdded}
      onDelete={handleDelete}
      expandExtra={expandExtra}
      deletable={target.kind === 'system' || canRemoveComponent(name)}
      persistKey={`${target.kind}:${name}`}
      dataTestId={`entity-panel-${entity.label}`}
    >
      <EntityForm data={data} fields={fields} />
    </CollapsePanel>
  );
};
