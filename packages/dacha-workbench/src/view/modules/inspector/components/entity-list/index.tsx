import { useMemo, ReactElement } from 'react';
import { useTranslation } from 'react-i18next';

import type { SchemasDataEntry } from '../../../../providers';
import { formatWidgetName } from '../../../../../utils/format-widget-name';

import * as styles from './entity-list.module.css';
import { EntityPicker } from './entity-picker';
import { Panels } from './panels';
import { DraggablePanels } from './draggable-panels';

import type { EntityTarget } from './types';

interface EntityListProps {
  entities: SchemasDataEntry[];
  addedEntities: Set<string>;
  placeholder: string;
  target: EntityTarget;
  sort?: boolean;
  onDragEntity?: (from: number, to: number) => void;
  draggable?: boolean;
  onCreate: (name: string, path: string) => void;
}

export const EntityList = ({
  entities,
  addedEntities,
  placeholder,
  target,
  sort = false,
  onDragEntity,
  draggable,
  onCreate,
}: EntityListProps): ReactElement => {
  const { t } = useTranslation();

  const panels = useMemo(() => {
    const entitiesByName = entities.reduce(
      (acc, entity) => {
        acc[entity.name] = entity;
        return acc;
      },
      {} as Record<string, SchemasDataEntry | undefined>,
    );

    const widgets = Array.from(addedEntities).map((name) => {
      const entity = entitiesByName[name];

      if (!entity) {
        return {
          id: `${name}`,
          label: formatWidgetName(name),
          data: { name },
        };
      }

      return {
        id: `${entity.name}`,
        label: entity.schema.title
          ? t(entity.schema.title, { ns: entity.namespace })
          : formatWidgetName(entity.name),
        data: entity,
      };
    });

    if (sort) {
      widgets.sort((a, b) => {
        const labelA = a.label.toLowerCase();
        const labelB = b.label.toLowerCase();

        if (labelA < labelB) {
          return -1;
        }
        if (labelA > labelB) {
          return 1;
        }
        return 0;
      });
    }

    return widgets;
  }, [entities, addedEntities, sort]);

  return (
    <div className={styles.entityList}>
      {draggable && panels ? (
        <DraggablePanels
          panels={panels}
          target={target}
          onDragEntity={onDragEntity}
        />
      ) : null}

      {!draggable && panels ? <Panels panels={panels} target={target} /> : null}

      <EntityPicker
        entities={entities}
        addedEntities={addedEntities}
        placeholder={placeholder}
        target={target}
        onCreate={onCreate}
      />
    </div>
  );
};
