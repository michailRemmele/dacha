import type { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { EditorWidget, type WidgetProps } from 'dacha-workbench';

import { Editor } from './editor';
import { AnimationEditorProvider } from './editor/providers';

const AnimationEditor: FC = () => (
  <AnimationEditorProvider>
    <Editor />
  </AnimationEditorProvider>
);

export const AnimationWidget: FC<WidgetProps> = ({ fields }) => {
  const { t } = useTranslation();

  return (
    <EditorWidget
      fields={fields}
      editor={AnimationEditor}
      title={t('assets.animation.editor.title')}
    />
  );
};
