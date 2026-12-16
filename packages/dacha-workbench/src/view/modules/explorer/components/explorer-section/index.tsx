import { useState, useEffect, type FC, type PropsWithChildren } from 'react';
import { Button, Flex } from 'antd';
import { useTranslation } from 'react-i18next';

import { Modal } from '../../../../components';
import { useStore } from '../../../../hooks';
import type { RemovalPreview } from '../../../../../project';

import {
  useExplorerActions,
  ExplorerActionsContext,
  type Section,
} from './actions';

export const ExplorerSection: FC<
  PropsWithChildren<{ collection: Section }>
> = ({ collection, children }) => {
  const { editor } = useStore();
  const { t } = useTranslation();
  const [pending, setPending] = useState<RemovalPreview>();
  const actions = useExplorerActions(collection, setPending);

  useEffect(() => {
    if (!pending) {
      return;
    }

    const dismissStaleConfirmation = (): void => {
      if (!pending.isCurrent(editor.getSnapshot())) {
        setPending(undefined);
      }
    };

    const unsubscribe = editor.subscribe(dismissStaleConfirmation);
    dismissStaleConfirmation();

    return unsubscribe;
  }, [editor, pending]);

  return (
    <ExplorerActionsContext.Provider value={actions}>
      {children}
      {pending?.counts && (
        <Modal
          open
          title={t('explorer.templates.delete.title')}
          width={400}
          onCancel={() => setPending(undefined)}
        >
          <Flex vertical gap="middle" style={{ padding: 16 }}>
            <div>{t('explorer.templates.delete.counts', pending.counts)}</div>
            <Flex justify="end" gap="small">
              <Button onClick={() => setPending(undefined)}>
                {t('explorer.templates.delete.cancel')}
              </Button>
              <Button
                danger
                type="primary"
                onClick={() => {
                  setPending(undefined);

                  if (pending.isCurrent(editor.getSnapshot())) {
                    editor.execute((draft) =>
                      draft.remove(pending.refs, pending),
                    );
                  }
                }}
              >
                {t('explorer.actionBar.delete.button.title')}
              </Button>
            </Flex>
          </Flex>
        </Modal>
      )}
    </ExplorerActionsContext.Provider>
  );
};
