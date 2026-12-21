import { useCallback, useMemo, FC, ReactElement } from 'react';
import { useTranslation } from 'react-i18next';

import type { WidgetSchema } from '../../../../../types/widget-schema';

import { useEditor } from '../../../../hooks';
import type { SchemasDataEntry } from '../../../../providers';
import { formatWidgetName } from '../../../../../utils/format-widget-name';
import { EntityMultiselect } from '../entity-picker';

import * as styles from './entity-list.module.css';
import type { EntityTarget } from './types';

interface EntityPickerProps {
  entities: SchemasDataEntry[];
  addedEntities: Set<string>;
  placeholder: string;
  target: EntityTarget;
  onCreate: (name: string, path: string) => void;
}

export const EntityPicker: FC<EntityPickerProps> = ({
  entities,
  addedEntities,
  placeholder,
  target,
  onCreate,
}): ReactElement => {
  const { t } = useTranslation();
  const editor = useEditor();

  const options = useMemo(
    () =>
      entities
        .filter((entity) => !addedEntities.has(entity.name))
        .map((entity) => ({
          label: entity.schema.title
            ? t(entity.schema.title, { ns: entity.namespace })
            : formatWidgetName(entity.name),
          value: entity.name,
          icon: entity.schema.icon,
        })),
    [entities, addedEntities],
  );
  const schemasMap = useMemo(
    () =>
      entities.reduce(
        (acc, entity) => {
          acc[entity.name] = entity.schema;
          return acc;
        },
        {} as Record<string, WidgetSchema>,
      ),
    [entities],
  );

  const handleAdd = useCallback(
    (value: string) => {
      const fields = schemasMap[value].fields ?? [];
      editor.execute((project) => {
        if (target.kind === 'system') {
          project.systems.add(value, fields);
        } else {
          const { actor } = target;
          project.actors(actor.context).components(actor.id).add(value, fields);
        }
      });
    },
    [schemasMap, target, editor],
  );

  return (
    <EntityMultiselect
      className={styles.entityPicker}
      options={options}
      onAdd={handleAdd}
      onCreate={onCreate}
      placeholder={placeholder}
      type={target.kind}
    />
  );
};
