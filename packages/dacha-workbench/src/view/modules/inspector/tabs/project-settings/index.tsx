import { useMemo, FC } from 'react';
import { useTranslation, I18nextProvider } from 'react-i18next';
import { FieldControl } from '../../components/input-field';

import { useStore, useProject } from '../../../../hooks';
import { Form } from '../../components';
import { ReferenceSelect } from '../../components/widget/field-types/reference';
import { Widget } from '../../components/widget';
import { CustomWidget } from '../../components/custom-widget';
import { CollapsePanel } from '../../components/collapse-panel';
import { globalOptionsSchema } from '../../widgets';
import { NAMESPACE_EDITOR } from '../../../../providers/schemas-provider/consts';
import { formatWidgetName } from '../../../../../utils/format-widget-name';

export const ProjectSettings: FC = () => {
  const { t, i18n } = useTranslation();

  const { editor } = useStore();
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
      <FieldControl
        initialValue={startSceneId}
        commit={(value) =>
          editor.execute((project) => {
            project.startSceneId = value as string | null;
          })
        }
        component={ReferenceSelect}
        label={t('inspector.projectSettings.field.startScene.label')}
        options={sceneOptions}
      />
      <div>{t('inspector.projectSettings.globalOptions.title')}</div>

      <>
        {widgets.map(([key, schema]) => {
          const path = ['globalOptions', `name:${key}`, 'options'];

          return (
            <CollapsePanel
              key={key}
              title={formatWidgetName(key)}
              icon={schema.icon}
              deletable={false}
            >
              {schema.view ? (
                <CustomWidget
                  {...schema}
                  path={path}
                  namespace={NAMESPACE_EDITOR}
                />
              ) : (
                <I18nextProvider i18n={i18n} defaultNS={NAMESPACE_EDITOR}>
                  <Widget {...schema} path={path} />
                </I18nextProvider>
              )}
            </CollapsePanel>
          );
        })}
      </>
    </Form>
  );
};
