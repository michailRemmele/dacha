import { useEffect, type FC } from 'react';
import { Button, Flex } from 'antd';
import { useTranslation } from 'react-i18next';

import { Modal } from '../../../../components';
import { useEditor, useProject } from '../../../../hooks';
import type { RemovalPreview } from '../../../../../project';

import * as styles from './removal-confirmation.module.css';

interface RemovalConfirmationProps {
  pending: RemovalPreview;
  onClose: () => void;
}

export const RemovalConfirmation: FC<RemovalConfirmationProps> = ({
  pending,
  onClose,
}) => {
  const editor = useEditor();
  const isCurrent = useProject((project) => pending.isCurrent(project));
  const { t } = useTranslation();

  useEffect(() => {
    if (!isCurrent) {
      onClose();
    }
  }, [isCurrent, onClose]);

  const templateCount = pending.refs.filter(
    (ref) => ref.kind === 'template',
  ).length;
  const counts = Object.entries(pending.counts ?? {}).filter(
    ([, count]) => count > 0,
  );

  return (
    <Modal
      open
      title={t('explorer.templates.delete.title', { count: templateCount })}
      width={350}
      onCancel={onClose}
    >
      <Flex vertical gap="middle" style={{ padding: 16 }}>
        <div>
          {t('explorer.templates.delete.message')}
          <ul className={styles.removalCounts}>
            {counts.map(([kind, count]) => (
              <li key={kind}>
                {t(`explorer.templates.delete.${kind}`, { count })}
              </li>
            ))}
          </ul>
        </div>
        <Flex justify="end" gap="small">
          <Button onClick={onClose}>
            {t('explorer.templates.delete.cancel')}
          </Button>
          <Button
            danger
            type="primary"
            onClick={() => {
              onClose();

              if (pending.isCurrent(editor.getSnapshot())) {
                editor.execute((draft) => draft.remove(pending.refs, pending));
              }
            }}
          >
            {t('explorer.actionBar.delete.button.title')}
          </Button>
        </Flex>
      </Flex>
    </Modal>
  );
};
