import { Transform } from 'dacha';
import { useCallback, useMemo, ReactElement } from 'react';

import { useInspectorConfig } from '../../../../hooks/use-inspector-config';
import { CollapsePanel } from '../collapse-panel';
import { useStore, useCommander } from '../../../../hooks';
import { deleteValue } from '../../../../commands';

import { TransformForm } from './transform-form';
import { CONFIG_KEY_MAP, PATH_FIELD_MAP, NON_DELETABLE_MAP } from './consts';
import { EntityForm } from './entity-form';
import type { Entity, EntityType } from './types';

import * as styles from './entity-list.module.css';

export interface EntityPanelProps {
  path: string[];
  entity: Entity;
  type: EntityType;
  expandExtra?: ReactElement | ReactElement[];
}

export const EntityPanel = ({
  path,
  entity,
  type,
  expandExtra,
}: EntityPanelProps): ReactElement => {
  const { editor } = useStore();
  const { dispatch } = useCommander();

  const { actor } = useInspectorConfig();
  const entityPath = useMemo(
    () => path.concat(PATH_FIELD_MAP[type], `name:${entity.data.name}`),
    [entity, path, type],
  );
  const widgetPath = useMemo(
    () => entityPath.concat(CONFIG_KEY_MAP[type]),
    [entityPath, type],
  );

  const handleDelete = useCallback(() => {
    if (type === 'system') {
      editor.execute((project) => project.systems.remove(entity.data.name));
      return;
    }
    dispatch(deleteValue(entityPath));
  }, [dispatch, entityPath, type, editor, entity.data.name]);

  return (
    <CollapsePanel
      className={!entity.data.schema ? styles.noSchema : undefined}
      title={entity.label}
      icon={entity.data.schema?.icon}
      onDelete={handleDelete}
      expandExtra={expandExtra}
      deletable={!NON_DELETABLE_MAP[type].includes(entity.data.name)}
      persistKey={`${type}:${entity.data.name}`}
      dataTestId={`entity-panel-${entity.label}`}
    >
      {actor &&
      type === 'component' &&
      entity.data.name === Transform.componentName &&
      entity.data.schema?.fields ? (
        <TransformForm actor={actor} fields={entity.data.schema.fields} />
      ) : (
        <EntityForm {...entity} path={widgetPath} />
      )}
    </CollapsePanel>
  );
};
