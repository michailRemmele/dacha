import { useCallback, forwardRef, ReactNode } from 'react';

import * as styles from './list-wrapper.module.css';

interface ListWrapperProps {
  children: ReactNode;
  onContextMenu?: React.MouseEventHandler<HTMLDivElement>;
  onClickOutside?: () => void;
}

export const ListWrapper = forwardRef<HTMLDivElement, ListWrapperProps>(
  ({ children, onClickOutside, onContextMenu }, ref) => {
    const handleClick = useCallback(
      (event: React.MouseEvent<HTMLDivElement>) => {
        if (event.target === event.currentTarget) {
          onClickOutside?.();
        }
      },
      [onClickOutside],
    );

    return (
      <div
        ref={ref}
        className={styles.listWrapper}
        role="presentation"
        onContextMenu={onContextMenu}
        onClick={handleClick}
      >
        {children}
      </div>
    );
  },
);
