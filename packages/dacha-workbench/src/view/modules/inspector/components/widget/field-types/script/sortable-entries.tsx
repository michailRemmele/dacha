import { useCallback, type FC, type ReactNode } from 'react';

import type { WidgetField } from '../../../../../../../project/fields';

import type { WidgetSchema } from '../../../../../../../types/widget-schema';
import { SortableList } from '../../../sortable-list';

import { ScriptEntryPanel } from './script-entry-panel';

export interface ListEntry {
  id: string;
  name: string;
  options?: Record<string, unknown>;
}

interface SortableEntriesProps {
  entries: ListEntry[];
  field: WidgetField;
  schemas: Record<string, WidgetSchema>;
  context?: Record<string, unknown>;
  onDelete: (id: string) => void;
  onMove: (from: number, to: number) => void;
}

const getKey = (entry: ListEntry): string => entry.id;

export const SortableEntries: FC<SortableEntriesProps> = ({
  entries,
  field,
  schemas,
  context,
  onDelete,
  onMove,
}) => {
  const renderEntry = useCallback(
    (entry: ListEntry, _index: number, handle: ReactNode) => (
      <ScriptEntryPanel
        entry={entry}
        field={field}
        schema={schemas[entry.name]}
        context={context}
        extra={handle}
        onDelete={onDelete}
      />
    ),
    [field, schemas, context, onDelete],
  );

  return (
    <SortableList
      items={entries}
      getKey={getKey}
      renderItem={renderEntry}
      onMove={onMove}
      handleTestId="script-entry-handle"
    />
  );
};
