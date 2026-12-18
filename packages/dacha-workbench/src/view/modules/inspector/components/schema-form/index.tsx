import type { FC } from 'react';
import { useTranslation, I18nextProvider } from 'react-i18next';
import type { WidgetSchema } from '../../../../../types/widget-schema';
import type { FieldOwner } from '../../../../../project/fields/owner';
import { useFields } from '../../hooks/use-fields';
import { Widget } from '../widget';

interface Props {
  owner: FieldOwner;
  schema: WidgetSchema;
  namespace: string;
}

export const SchemaForm: FC<Props> = ({ owner, schema, namespace }) => {
  const { i18n } = useTranslation();
  const fields = useFields(owner, schema);
  const View = schema.view ?? Widget;
  if (!fields) {
    return null;
  }
  return (
    <I18nextProvider i18n={i18n} defaultNS={namespace}>
      <View fields={fields} />
    </I18nextProvider>
  );
};
