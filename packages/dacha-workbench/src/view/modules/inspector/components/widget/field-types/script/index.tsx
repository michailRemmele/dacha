import { useCallback, type FC } from 'react';
import type { ScriptFieldKind } from 'dacha';

import { SingleScriptField, type SingleEntry } from './single-script-field';
import { ScriptListField } from './script-list-field';
import type { ListEntry } from './sortable-entries';

export interface ScriptFieldProps {
  value?: SingleEntry | ListEntry[] | null;
  onChange: (value: unknown) => void;
  onAccept: () => void;
  label: string;
  'aria-describedby'?: string;
  kind: ScriptFieldKind;
  multiple?: boolean;
  unique?: boolean;
  sortable?: boolean;
}

export const ScriptField: FC<ScriptFieldProps> = ({
  value,
  onChange,
  onAccept,
  label,
  'aria-describedby': describedBy,
  kind,
  multiple,
  unique,
  sortable,
}) => {
  const commit = useCallback(
    (next: unknown) => {
      onChange(next);
      onAccept();
    },
    [onChange, onAccept],
  );

  return multiple ? (
    <ScriptListField
      aria-describedby={describedBy}
      entries={(value as ListEntry[] | undefined) ?? []}
      onCommit={commit}
      kind={kind}
      label={label}
      unique={unique}
      sortable={sortable}
    />
  ) : (
    <SingleScriptField
      aria-describedby={describedBy}
      value={value as SingleEntry | null | undefined}
      onCommit={commit}
      kind={kind}
      label={label}
    />
  );
};
