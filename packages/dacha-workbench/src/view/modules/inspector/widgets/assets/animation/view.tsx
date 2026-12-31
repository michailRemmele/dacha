import { useContext, useEffect, useRef, useState, type FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from 'antd';

import type { HotkeysScope } from '../../../../../providers/hotkeys-provider';
import { openFieldTarget } from '../../../../../../editor/widget-fields';
import { useEditor } from '../../../../../hooks/use-editor';
import { InspectedEntityContext } from '../../../../../providers/entity-explorer-provider/inspected';
import { Modal } from '../../../../../components';
import type { WidgetProps } from '../../../../../../types/widget-schema';

import { Editor } from './editor';
import { AnimationEditorProvider } from './editor/providers';

export const AnimationWidget: FC<WidgetProps> = ({ fields }) => {
  const asset = useContext(InspectedEntityContext);
  const { t } = useTranslation();
  const editor = useEditor();
  const [session, setSession] = useState<{
    assetId: string;
    scope: HotkeysScope;
  }>();
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!session) {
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
  }, [session]);

  if (asset?.kind !== 'asset') {
    return null;
  }

  return (
    <div>
      <Button
        ref={trigger}
        onClick={() => {
          const { key } = openFieldTarget(fields, editor.getSnapshot());
          setSession({
            assetId: asset.id,
            scope: { getTarget: () => ({ key }) },
          });
        }}
        block
      >
        {t('assets.animation.openEditorButton.title')}
      </Button>
      {session && (
        <Modal
          scope={session.scope}
          title={t('assets.animation.editor.title')}
          open
          onCancel={() => setSession(undefined)}
          width="90%"
        >
          <AnimationEditorProvider
            assetId={session.assetId}
            schema={fields.schema}
          >
            <Editor />
          </AnimationEditorProvider>
        </Modal>
      )}
    </div>
  );
};
