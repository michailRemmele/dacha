import { useMemo, useCallback, type FC } from 'react';
import type { ScriptFieldKind } from 'dacha';

import { useSchemas } from '../../../../../../hooks';
import { buildInitialState } from '../../../../../../../schema/initial-state';
import { cx } from '../../../../../../../utils/cx';
import { formatWidgetName } from '../../../../../../../utils/format-widget-name';
import { WidgetFieldRow } from '../../widget-field-row';
import { EntitySelect } from '../../../entity-picker';

import { ScriptOptions } from './script-entry-panel';
import * as styles from './script-field.module.css';

export interface SingleEntry {
  name: string;
  options?: Record<string, unknown>;
}

interface SingleScriptFieldProps {
  'aria-describedby'?: string;
  value?: SingleEntry | null;
  onCommit: (value: SingleEntry | null) => void;
  kind: ScriptFieldKind;
  label: string;
}

export const SingleScriptField: FC<SingleScriptFieldProps> = ({
  'aria-describedby': describedBy,
  value,
  onCommit,
  kind,
  label,
}) => {
  const schemas = useSchemas(kind);

  const options = useMemo(
    () =>
      Object.keys(schemas).map((name) => ({
        label: formatWidgetName(name),
        value: name,
      })),
    [schemas],
  );
  const schema = value ? schemas[value.name] : undefined;

  const handleAdd = useCallback(
    (name: string | null) => {
      onCommit(
        name === null
          ? null
          : { name, options: buildInitialState(schemas[name].fields ?? []) },
      );
    },
    [onCommit, schemas],
  );

  const handleCreate = useCallback(
    (name: string, filepath: string) => {
      window.electron.createBehavior(name, filepath, kind);
    },
    [kind],
  );

  return (
    <div className={cx(value && !schema && styles.noSchema)}>
      <WidgetFieldRow label={label}>
        <EntitySelect
          aria-describedby={describedBy}
          options={options}
          type={kind}
          onAdd={handleAdd}
          onCreate={handleCreate}
          value={value?.name ?? null}
        />
      </WidgetFieldRow>
      {value ? <ScriptOptions kind={kind} schema={schema} /> : null}
    </div>
  );
};
