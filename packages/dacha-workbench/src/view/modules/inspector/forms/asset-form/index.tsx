import { FieldControl } from '../../components/input-field';
import { getIdByPath } from '../../../../../utils/entity-paths/get-id-by-path';
import { useProject, useStore } from '../../../../hooks';
import { useMemo, useContext, FC } from 'react';
import { useTranslation, I18nextProvider } from 'react-i18next';

import { SchemasContext } from '../../../../providers';
import { LabelledTextInput, Form } from '../../components';
import { Widget } from '../../components/widget';
import type { FormComponentProps } from '../types';

export const AssetForm: FC<FormComponentProps> = ({ path }) => {
  const { editor } = useStore();
  const id = getIdByPath(path);
  const asset = useProject((project) => project.assets.find(id));
  const { t, i18n } = useTranslation();
  const { assets } = useContext(SchemasContext);

  const schemaEntry = useMemo(
    () => assets.find((entry) => entry.name === asset?.kind),
    [assets, asset?.kind],
  );

  const dataPath = useMemo(() => path.concat('data'), [path]);

  if (!asset || !schemaEntry) {
    return null;
  }

  const { view: View } = schemaEntry.schema;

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

      <I18nextProvider i18n={i18n} defaultNS={schemaEntry.namespace}>
        {View ? (
          <View {...schemaEntry.schema} path={dataPath} />
        ) : (
          <Widget {...schemaEntry.schema} path={dataPath} />
        )}
      </I18nextProvider>
    </Form>
  );
};
