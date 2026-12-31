import type { FC, MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { cx } from '../../../../../../../../../utils/cx';

import * as styles from './timeline.module.css';

interface FrameProps {
  isSelected?: boolean;
  isCut?: boolean;
  id: string;
  title: string;
  onSelect: (id: string, event: MouseEvent<HTMLButtonElement>) => void;
}

export const Frame: FC<FrameProps> = ({
  isSelected,
  isCut,
  id,
  title,
  onSelect,
}) => {
  const { t } = useTranslation();
  const handleSelect = (event: MouseEvent<HTMLButtonElement>): void =>
    onSelect(id, event);

  return (
    <button
      type="button"
      aria-pressed={isSelected}
      className={cx(
        styles.frameButton,
        isSelected && styles.frameButtonSelected,
        isCut && styles.frameButtonCut,
      )}
      onClick={handleSelect}
    >
      {t('assets.animation.editor.frame.title', { index: title })}
    </button>
  );
};
