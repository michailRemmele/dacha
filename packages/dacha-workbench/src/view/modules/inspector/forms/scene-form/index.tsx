import { FC } from 'react';
import { useTranslation } from 'react-i18next';

import { FieldControl } from '../../components/input-field';
import { useProject, useStore } from '../../../../hooks';
import { LabelledTextInput, Form } from '../../components';
import type { FormComponentProps } from '../types';

export const SceneForm: FC<FormComponentProps> = ({ id }) => {
  const { editor } = useStore();

  const scene = useProject((project) => project.scenes.find(id));
  const { t } = useTranslation();

  return (
    <Form>
      <FieldControl
        initialValue={scene?.name}
        commit={(value) =>
          editor.execute((project) =>
            project.scenes.rename(id, value as string),
          )
        }
        component={LabelledTextInput}
        label={t('inspector.sceneForm.field.name.label')}
      />
    </Form>
  );
};
