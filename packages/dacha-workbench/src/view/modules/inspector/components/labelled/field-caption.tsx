import { useEffect, useState, type FC } from 'react';
import { Tooltip } from 'antd';

import * as styles from './labelled.module.css';

interface FieldCaptionProps {
  label: string;
  className: string;
  description?: string;
}

export const FieldCaption: FC<FieldCaptionProps> = ({
  label,
  className,
  description,
}) => {
  const [phase, setPhase] = useState<'idle' | 'pending' | 'open'>('idle');
  const active = phase !== 'idle';

  // Cancel pending and visible help without intercepting input or editor commands.
  useEffect(() => {
    if (!active) {
      return;
    }

    const dismiss = (): void => setPhase('idle');
    document.addEventListener('keydown', dismiss, true);
    document.addEventListener('pointerdown', dismiss, true);
    document.addEventListener('scroll', dismiss, true);
    return (): void => {
      document.removeEventListener('keydown', dismiss, true);
      document.removeEventListener('pointerdown', dismiss, true);
      document.removeEventListener('scroll', dismiss, true);
    };
  }, [active]);

  return (
    <Tooltip
      open={phase === 'open'}
      onOpenChange={(open) => {
        if (active) {
          setPhase(open ? 'open' : 'idle');
        }
      }}
      placement="left"
      mouseEnterDelay={0.7}
      mouseLeaveDelay={0.15}
      destroyOnHidden
      classNames={{ root: styles.tooltip }}
      title={
        active && (
          <>
            <strong>{label}</strong>
            {description && <div>{description}</div>}
          </>
        )
      }
    >
      <span
        className={className}
        onMouseEnter={({ currentTarget: caption, buttons }) => {
          if (active || buttons !== 0) {
            return;
          }

          if (description || caption.scrollWidth > caption.clientWidth) {
            setPhase('pending');
          }
        }}
        onMouseLeave={() => {
          if (phase === 'pending') {
            setPhase('idle');
          }
        }}
        onContextMenu={() => setPhase('idle')}
      >
        {label}
      </span>
    </Tooltip>
  );
};
