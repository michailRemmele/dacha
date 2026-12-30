import type { ScriptFieldKind } from 'dacha';
import { useCallback, type FC, type ReactNode } from 'react';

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
  kind: ScriptFieldKind;
  schemas: Record<string, WidgetSchema>;
  onDelete: (id: string) => void;
  onMove: (from: number, to: number) => void;
}

const getKey = (entry: ListEntry): string => entry.id;

export const SortableEntries: FC<SortableEntriesProps> = ({
  entries,
  kind,
  schemas,
  onDelete,
  onMove,
}) => {
  const renderEntry = useCallback(
    (entry: ListEntry, _index: number, handle: ReactNode) => (
      <ScriptEntryPanel
        entry={entry}
        kind={kind}
        schema={schemas[entry.name]}
        extra={handle}
        onDelete={onDelete}
      />
    ),
    [kind, schemas, onDelete],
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
