import { useCallback, type FC, type ReactNode } from 'react';
import { useTranslation, I18nextProvider } from 'react-i18next';

import type { WidgetField } from '../../../../../../../project/fields';

import type { WidgetSchema } from '../../../../../../../types/widget-schema';
import { formatWidgetName } from '../../../../../../../utils/format-widget-name';
import { cx } from '../../../../../../../utils/cx';
import { NAMESPACE_EXTENSION } from '../../../../../../providers/schemas-provider/consts';
import { Section } from '../../../section';
import { Widget } from '../..';

import type { ListEntry } from './sortable-entries';
import * as styles from './script-field.module.css';

interface ScriptOptionsProps {
  id?: string;
  field: WidgetField;
  schema?: WidgetSchema;
  context?: Record<string, unknown>;
}

export const ScriptOptions: FC<ScriptOptionsProps> = ({
  field,
  id,
  schema,
  context,
}) => {
  const { t, i18n } = useTranslation();

  if (!schema) {
    return (
      <div className={styles.message}>{t('scriptField.noSchema.title')}</div>
    );
  }
  const View = schema.view ?? Widget;
  const fields = field.script(schema, id);
  return (
    <I18nextProvider i18n={i18n} defaultNS={NAMESPACE_EXTENSION}>
      <View fields={{ ...fields, context }} />
    </I18nextProvider>
  );
};

export interface ScriptEntryPanelProps {
  entry: ListEntry;
  field: WidgetField;
  schema?: WidgetSchema;
  extra?: ReactNode;
  context?: Record<string, unknown>;
  onDelete: (id: string) => void;
}

export const ScriptEntryPanel: FC<ScriptEntryPanelProps> = ({
  entry,
  field,
  schema,
  extra,
  context,
  onDelete,
}) => {
  const { t } = useTranslation();

  const handleDelete = useCallback(() => {
    onDelete(entry.id);
  }, [onDelete, entry.id]);

  return (
    <Section
      className={cx(!schema && styles.noSchema)}
      title={
        schema?.title
          ? t(schema.title, { ns: NAMESPACE_EXTENSION })
          : formatWidgetName(entry.name)
      }
      onDelete={handleDelete}
      extra={extra}
    >
      <ScriptOptions
        field={field}
        id={entry.id}
        schema={schema}
        context={context}
      />
    </Section>
  );
};
