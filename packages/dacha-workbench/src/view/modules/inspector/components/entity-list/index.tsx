import { useMemo, type ReactElement } from 'react';
import { useTranslation } from 'react-i18next';

import { useEditor } from '../../../../hooks';
import type { SchemasDataEntry } from '../../../../providers';
import { formatWidgetName } from '../../../../../utils/format-widget-name';

import { EntityMultiselect } from '../entity-picker';
import { ComponentPanels } from './component-panels';
import { DraggablePanels } from './draggable-panels';
import type { EntityTarget } from './types';

import * as styles from './entity-list.module.css';

interface EntityListProps {
  entities: SchemasDataEntry[];
  activeNames: Set<string>;
  removedComponents?: string[];
  placeholder: string;
  target: EntityTarget;
  onDragEntity?: (from: number, to: number) => void;
  onCreate: (name: string, path: string) => void;
}

export const EntityList = ({
  entities,
  activeNames,
  removedComponents,
  placeholder,
  target,
  onDragEntity,
  onCreate,
}: EntityListProps): ReactElement => {
  const editor = useEditor();
  const { t } = useTranslation();

  const { panels, options, byName } = useMemo(() => {
    const byName = new Map(entities.map((entry) => [entry.name, entry]));

    const getLabel = (name: string): string => {
      const entry = byName.get(name);
      return entry?.schema.title
        ? t(entry.schema.title, { ns: entry.namespace })
        : formatWidgetName(name);
    };

    // Removed components have a Restore row but are still available to add.
    const options = entities
      .filter(({ name }) => !activeNames.has(name))
      .map(({ name, schema }) => ({
        value: name,
        label: getLabel(name),
        icon: schema.icon,
      }));

    const names = new Set(activeNames);
    removedComponents?.forEach((name) => names.add(name));
    const panels = Array.from(names, (name) => ({
      id: name,
      label: getLabel(name),
      data: byName.get(name),
    }));

    if (target.kind === 'component') {
      panels.sort((a, b) => {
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

    return { panels, options, byName };
  }, [entities, activeNames, removedComponents, target.kind, t]);

  const handleAdd = (name: string): void => {
    const entry = byName.get(name);
    if (!entry) {
      return;
    }

    const fields = entry.schema.fields ?? [];
    editor.execute((project) => {
      if (target.kind === 'system') {
        project.systems.add(name, fields);
      } else {
        const { actor } = target;
        project.actors(actor.context).components(actor.id).add(name, fields);
      }
    });
  };

  return (
    <div className={styles.entityList}>
      {target.kind === 'system' ? (
        <DraggablePanels
          panels={panels}
          target={target}
          onDragEntity={onDragEntity}
        />
      ) : (
        <ComponentPanels panels={panels} target={target} active={activeNames} />
      )}

      <EntityMultiselect
        className={styles.entityPicker}
        options={options}
        onAdd={handleAdd}
        placeholder={placeholder}
        type={target.kind}
        onCreate={onCreate}
      />
    </div>
  );
};
