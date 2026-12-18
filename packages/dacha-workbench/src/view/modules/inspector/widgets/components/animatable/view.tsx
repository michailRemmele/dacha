import { useCallback, useState, FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from 'antd';

import { useActor } from '../../../hooks/use-actor';

import { ANIMATION_EDITOR_SCOPE } from '../../../../../../consts/scopes';
import { CommandScopeProvider } from '../../../../../providers';
import { Modal } from '../../../../../components';
import type { WidgetProps } from '../../../../../../types/widget-schema';

import { Editor } from './editor';
import { AnimationEditorProvider } from './editor/providers';

export const AnimatableWidget: FC<WidgetProps> = ({ fields }) => {
  const actor = useActor();
  const { t } = useTranslation();

  const [open, setOpen] = useState(false);

  const handleEditorOpen = useCallback(() => setOpen(true), []);
  const handleEditorClose = useCallback(() => setOpen(false), []);

  if (!actor) {
    return null;
  }
  return (
    <div>
      <Button onClick={handleEditorOpen} block>
        {t('components.animatable.openEditorButton.title')}
      </Button>
      {open && (
        <Modal
          title={t('components.animatable.editor.title')}
          open={open}
          onCancel={handleEditorClose}
          width="90%"
        >
          <CommandScopeProvider name={ANIMATION_EDITOR_SCOPE}>
            <AnimationEditorProvider actor={actor} schema={fields.schema}>
              <Editor />
            </AnimationEditorProvider>
          </CommandScopeProvider>
        </Modal>
      )}
    </div>
  );
};
