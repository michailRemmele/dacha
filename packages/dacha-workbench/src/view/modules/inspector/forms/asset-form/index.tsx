import { useMemo, useContext, FC } from 'react';
import { useTranslation } from 'react-i18next';

import { SchemaForm } from '../../components/schema-form';

import { FieldControl } from '../../components/input-field';
import { useProject, useEditor } from '../../../../hooks';
import { SchemasContext } from '../../../../providers';
import { LabelledTextInput, Form } from '../../components';
import type { FormComponentProps } from '../types';

export const AssetForm: FC<FormComponentProps> = ({ id }) => {
  const editor = useEditor();

  const asset = useProject((project) => project.assets.find(id));
  const { t } = useTranslation();
  const { assets } = useContext(SchemasContext);

  const schemaEntry = useMemo(
    () => assets.find((entry) => entry.name === asset?.kind),
    [assets, asset?.kind],
  );

  if (!asset || !schemaEntry) {
    return null;
  }

  return (
    <Form>
      <FieldControl
        initialValue={asset?.name}
        commit={(value) =>
          editor.execute((project) =>
            project.assets.rename(id, value as string),
          )
        }
        component={LabelledTextInput}
        label={t('inspector.assetForm.field.name.label')}
      />

      <SchemaForm
        owner={{ kind: 'asset', id, assetKind: asset.kind }}
        schema={schemaEntry.schema}
        namespace={schemaEntry.namespace}
      />
    </Form>
  );
};
