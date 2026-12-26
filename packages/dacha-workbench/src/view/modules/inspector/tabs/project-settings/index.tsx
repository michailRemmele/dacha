import { useId, useMemo, type FC } from 'react';
import { useTranslation } from 'react-i18next';

import { SchemaForm } from '../../components/schema-form';
import { FieldControl } from '../../components/input-field';

import { useEditor, useProject } from '../../../../hooks';
import { Form } from '../../components';
import { FieldRow } from '../../components/field-row';
import { ReferenceSelect } from '../../components/reference-select';
import { CollapsePanel } from '../../components/collapse-panel';
import { globalOptionsSchema } from '../../widgets';
import { NAMESPACE_EDITOR } from '../../../../providers/schemas-provider/consts';
import { formatWidgetName } from '../../../../../utils/format-widget-name';

export const ProjectSettings: FC = () => {
  const { t } = useTranslation();

  const editor = useEditor();
  const startSceneDescriptionId = useId();
  const scenes = useProject((project) => project.scenes.all);
  const startSceneId = useProject((project) => project.startSceneId);

  const sceneOptions = useMemo(
    () =>
      scenes.map((scene) => ({
        title: scene.name,
        value: scene.id,
      })),
    [scenes],
  );

  const widgets = useMemo(
    () =>
      Object.entries(globalOptionsSchema).sort(([aKey], [bKey]) => {
        return aKey.localeCompare(bKey);
      }),
    [],
  );

  return (
    <Form>
      <FieldRow
        label={t('inspector.projectSettings.field.startScene.label')}
        description="The first scene the game loads. Choose one before starting the game."
        descriptionId={startSceneDescriptionId}
      >
        <FieldControl
          aria-describedby={startSceneDescriptionId}
          initialValue={startSceneId}
          commit={(value) =>
            editor.execute((project) => {
              project.startSceneId = value as string | null;
            })
          }
          component={ReferenceSelect}
          options={sceneOptions}
        />
      </FieldRow>
      <div>{t('inspector.projectSettings.globalOptions.title')}</div>

      <>
        {widgets.map(([key, schema]) => {
          return (
            <CollapsePanel
              key={key}
              title={formatWidgetName(key)}
              icon={schema.icon}
              deletable={false}
            >
              <SchemaForm
                owner={{ kind: 'setting', name: key }}
                schema={schema}
                namespace={NAMESPACE_EDITOR}
              />
            </CollapsePanel>
          );
        })}
      </>
    </Form>
  );
};
