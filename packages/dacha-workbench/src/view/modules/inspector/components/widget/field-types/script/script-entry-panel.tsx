import type { ScriptFieldKind } from 'dacha';
import { useCallback, useContext, type FC, type ReactNode } from 'react';
import { useTranslation, I18nextProvider } from 'react-i18next';

import type { WidgetSchema } from '../../../../../../../types/widget-schema';
import { formatWidgetName } from '../../../../../../../utils/format-widget-name';
import { cx } from '../../../../../../../utils/cx';
import { NAMESPACE_EXTENSION } from '../../../../../../providers/schemas-provider/consts';
import { Section } from '../../../section';
import { Widget } from '../..';
import { WidgetFieldContext } from '../../widget-field-context';

import type { ListEntry } from './sortable-entries';
import * as styles from './script-field.module.css';

interface ScriptOptionsProps {
  id?: string;
  kind: ScriptFieldKind;
  schema?: WidgetSchema;
}

export const ScriptOptions: FC<ScriptOptionsProps> = ({ kind, id, schema }) => {
  const { t, i18n } = useTranslation();
  const { field, data } = useContext(WidgetFieldContext);

  if (!schema) {
    return (
      <div className={styles.message}>{t('scriptField.noSchema.title')}</div>
    );
  }
  const View = schema.view ?? Widget;
  const fields = field.script(schema, id, { kind, context: data });
  return (
    <I18nextProvider i18n={i18n} defaultNS={NAMESPACE_EXTENSION}>
      <View fields={fields} />
    </I18nextProvider>
  );
};

export interface ScriptEntryPanelProps {
  entry: ListEntry;
  kind: ScriptFieldKind;
  schema?: WidgetSchema;
  extra?: ReactNode;
  onDelete: (id: string) => void;
}

export const ScriptEntryPanel: FC<ScriptEntryPanelProps> = ({
  entry,
  kind,
  schema,
  extra,
  onDelete,
}) => {
  const handleDelete = useCallback(() => {
    onDelete(entry.id);
  }, [onDelete, entry.id]);

  return (
    <Section
      className={cx(!schema && styles.noSchema)}
      title={formatWidgetName(entry.name)}
      onDelete={handleDelete}
      extra={extra}
    >
      <ScriptOptions kind={kind} id={entry.id} schema={schema} />
    </Section>
  );
};
