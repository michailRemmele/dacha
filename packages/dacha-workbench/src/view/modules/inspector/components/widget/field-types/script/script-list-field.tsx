import { useMemo, useCallback, type FC } from 'react';
import { useTranslation } from 'react-i18next';
import type { ScriptFieldKind } from 'dacha';

import type { WidgetField } from '../../../../../../../project/fields';

import { useSchemas } from '../../../../../../hooks';
import { buildInitialState } from '../../../../../../../schema/initial-state';
import { uuid } from '../../../../../../../utils/uuid';
import { formatWidgetName } from '../../../../../../../utils/format-widget-name';
import { WidgetFieldRow } from '../../widget-field-row';
import { EntityMultiselect } from '../../../entity-picker';
import { NewItemTracker } from '../../../new-item-tracker';

import { useListActions } from '../../widget-field-context';
import { ScriptEntryPanel } from './script-entry-panel';
import { SortableEntries, type ListEntry } from './sortable-entries';
import * as styles from './script-field.module.css';

interface ScriptListFieldProps {
  entries: ListEntry[];
  onCommit: (entries: ListEntry[]) => void;
  field: WidgetField;
  kind: ScriptFieldKind;
  label: string;
  'aria-describedby'?: string;
  unique?: boolean;
  sortable?: boolean;
  context?: Record<string, unknown>;
}

export const ScriptListField: FC<ScriptListFieldProps> = ({
  entries,
  onCommit,
  field,
  kind,
  label,
  'aria-describedby': describedBy,
  unique,
  sortable,
  context,
}) => {
  const { t } = useTranslation();
  const schemas = useSchemas(kind);

  const list = useListActions(entries, onCommit);
  const available = useMemo(() => {
    const taken = new Set(unique ? entries.map((entry) => entry.name) : []);
    return Object.keys(schemas)
      .filter((name) => !taken.has(name))
      .map((name) => ({ label: formatWidgetName(name), value: name }));
  }, [schemas, entries, unique]);

  const handleAdd = (name: string): void => {
    list.append({
      id: uuid(),
      name,
      options: buildInitialState(schemas[name].fields ?? []),
    });
  };

  const handleDelete = (id: string): void => list.remove(id);

  const handleMove = (from: number, to: number): void => {
    list.move(entries[from].id, entries[to].id);
  };

  const handleCreate = useCallback(
    (name: string, filepath: string) => {
      window.electron.createBehavior(name, filepath, kind);
    },
    [kind],
  );

  return (
    <div className={styles.list}>
      <WidgetFieldRow label={label} />

      {sortable ? (
        <SortableEntries
          entries={entries}
          field={field}
          schemas={schemas}
          context={context}
          onDelete={handleDelete}
          onMove={handleMove}
        />
      ) : (
        <NewItemTracker resetKey={kind}>
          {entries.map((entry) => (
            <ScriptEntryPanel
              key={entry.id}
              entry={entry}
              field={field}
              schema={schemas[entry.name]}
              context={context}
              onDelete={handleDelete}
            />
          ))}
        </NewItemTracker>
      )}

      <EntityMultiselect
        aria-describedby={describedBy}
        className={styles.picker}
        size="small"
        placeholder={t('scriptField.add', { name: formatWidgetName(kind) })}
        options={available}
        type={kind}
        onAdd={handleAdd}
        onCreate={handleCreate}
      />
    </div>
  );
};
