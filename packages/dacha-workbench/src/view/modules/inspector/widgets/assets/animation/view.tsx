import { useContext, useEffect, useRef, useState, type FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from 'antd';

import type { HistoryContext } from '../../../../../../editor';
import { InspectedEntityContext } from '../../../../../providers/entity-explorer-provider/inspected';
import { Modal } from '../../../../../components';
import type { WidgetProps } from '../../../../../../types/widget-schema';

import { Editor } from './editor';
import { AnimationEditorProvider } from './editor/providers';

export const AnimationWidget: FC<WidgetProps> = ({ fields }) => {
  const asset = useContext(InspectedEntityContext);
  const { t } = useTranslation();
  const [history, setHistory] = useState<HistoryContext>();
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!history) {
      return;
    }

    return (): void => {
      if (document.activeElement === document.body) {
        const target =
          trigger.current ??
          document.querySelector<HTMLElement>('[role="tree"]');
        target?.focus();
      }
    };
  }, [history]);

  if (asset?.kind !== 'asset') {
    return null;
  }

  return (
    <div>
      <Button
        ref={trigger}
        onClick={() => setHistory({ assetId: asset.id })}
        block
      >
        {t('assets.animation.openEditorButton.title')}
      </Button>
      {history && (
        <Modal
          history={history}
          title={t('assets.animation.editor.title')}
          open
          onCancel={() => setHistory(undefined)}
          width="90%"
        >
          <AnimationEditorProvider schema={fields.schema}>
            <Editor />
          </AnimationEditorProvider>
        </Modal>
      )}
    </div>
  );
};
