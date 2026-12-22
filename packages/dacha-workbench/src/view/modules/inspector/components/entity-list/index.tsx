import { useMemo, ReactElement } from 'react';
import { useTranslation } from 'react-i18next';

import type { SchemasDataEntry } from '../../../../providers';
import { formatWidgetName } from '../../../../../utils/format-widget-name';

import * as styles from './entity-list.module.css';
import { EntityPicker } from './entity-picker';
import { ComponentPanels } from './component-panels';
import { DraggablePanels } from './draggable-panels';

import type { EntityTarget } from './types';

interface EntityListProps {
  entities: SchemasDataEntry[];
  addedEntities: Set<string>;
  removedComponents?: string[];
  placeholder: string;
  target: EntityTarget;
  onDragEntity?: (from: number, to: number) => void;
  onCreate: (name: string, path: string) => void;
}

export const EntityList = ({
  entities,
  addedEntities,
  removedComponents,
  placeholder,
  target,
  onDragEntity,
  onCreate,
}: EntityListProps): ReactElement => {
  const { t } = useTranslation();

  const panels = useMemo(() => {
    const entitiesByName = new Map(
      entities.map((entity) => [entity.name, entity]),
    );
    const names = new Set(addedEntities);
    removedComponents?.forEach((name) => names.add(name));

    const widgets = Array.from(names, (name) => {
      const entity = entitiesByName.get(name);

      return {
        id: name,
        label: entity?.schema.title
          ? t(entity.schema.title, { ns: entity.namespace })
          : formatWidgetName(name),
        data: entity ?? { name },
      };
    });

    if (target.kind === 'component') {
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
  }, [entities, addedEntities, removedComponents, target.kind, t]);

  return (
    <div className={styles.entityList}>
      {target.kind === 'system' ? (
        <DraggablePanels
          panels={panels}
          target={target}
          onDragEntity={onDragEntity}
        />
      ) : (
        <ComponentPanels
          panels={panels}
          target={target}
          active={addedEntities}
        />
      )}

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
