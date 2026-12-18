import type { FC } from 'react';
import { useTranslation } from 'react-i18next';

import type { FieldOwner } from '../../../../../project/fields/owner';
import { SchemaForm } from '../schema-form';

import type { Entity } from './types';
import * as styles from './entity-list.module.css';

interface EntityFormProps extends Entity {
  owner: FieldOwner;
}

export const EntityForm: FC<EntityFormProps> = ({ data, owner }) => {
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
  return <SchemaForm owner={owner} schema={schema} namespace={namespace} />;
};
