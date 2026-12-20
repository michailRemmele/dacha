import { useCallback, useContext, useState, FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from 'antd';

import { InspectedEntityContext } from '../../../../../providers/entity-explorer-provider/inspected';

import { HistoryScopeProvider } from '../../../../../providers';
import { Modal } from '../../../../../components';
import type { WidgetProps } from '../../../../../../types/widget-schema';

import { Editor } from './editor';
import { AnimationEditorProvider } from './editor/providers';

export const AnimationWidget: FC<WidgetProps> = ({ fields }) => {
  const asset = useContext(InspectedEntityContext);
  const { t } = useTranslation();

  const [open, setOpen] = useState(false);

  const handleEditorOpen = useCallback(() => setOpen(true), []);
  const handleEditorClose = useCallback(() => setOpen(false), []);

  if (asset?.kind !== 'asset') {
    return null;
  }
  return (
    <div>
      <Button onClick={handleEditorOpen} block>
        {t('assets.animation.openEditorButton.title')}
      </Button>
      {open && (
        <Modal
          title={t('assets.animation.editor.title')}
          open={open}
          onCancel={handleEditorClose}
          width="90%"
        >
          <HistoryScopeProvider>
            <AnimationEditorProvider id={asset.id} schema={fields.schema}>
              <Editor />
            </AnimationEditorProvider>
          </HistoryScopeProvider>
        </Modal>
      )}
    </div>
  );
};
