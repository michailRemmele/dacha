import type { FC } from 'react';
import { useTranslation } from 'react-i18next';

import type { Fields } from '../../../../../project/fields';
import { SchemaView } from '../schema-form';

import type { Entity } from './types';
import * as styles from './entity-list.module.css';

interface EntityFormProps {
  data: Entity['data'];
  fields: Fields;
}

export const EntityForm: FC<EntityFormProps> = ({ data, fields }) => {
  const { t } = useTranslation();

  const { schema, namespace } = data;

  if (!schema || !namespace) {
    return (
      <div className={styles.entityForm}>
        {t('inspector.entityList.content.noSchema.title')}
      </div>
    );
  }

  if (!schema.view && !schema.fields?.length) {
    return (
      <div className={styles.entityForm}>
        {t('inspector.entityList.content.empty.title')}
      </div>
    );
  }

  return <SchemaView fields={fields} schema={schema} namespace={namespace} />;
};
