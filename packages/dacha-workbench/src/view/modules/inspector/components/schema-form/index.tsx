import type { FC } from 'react';
import { useTranslation, I18nextProvider } from 'react-i18next';

import type { WidgetSchema } from '../../../../../types/widget-schema';
import type { FieldOwner } from '../../../../../project/fields/owner';
import type { Fields } from '../../../../../editor/widget-fields';
import { useFields } from '../../hooks/use-fields';
import { Widget } from '../widget';

interface SchemaProps {
  schema: WidgetSchema;
  namespace: string;
}

interface SchemaFormProps extends SchemaProps {
  owner: FieldOwner;
}

interface SchemaViewProps extends SchemaProps {
  fields: Fields;
}

export const SchemaForm: FC<SchemaFormProps> = ({
  owner,
  schema,
  namespace,
}) => {
  const fields = useFields(owner, schema);

  if (!fields) {
    return null;
  }

  return <SchemaView fields={fields} schema={schema} namespace={namespace} />;
};

export const SchemaView: FC<SchemaViewProps> = ({
  fields,
  schema,
  namespace,
}) => {
  const { i18n } = useTranslation();
  const View = schema.view ?? Widget;

  return (
    <I18nextProvider i18n={i18n} defaultNS={namespace}>
      <View fields={fields} />
    </I18nextProvider>
  );
};
