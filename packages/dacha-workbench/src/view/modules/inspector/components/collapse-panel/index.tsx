import {
  useCallback,
  useContext,
  useEffect,
  useState,
  type FC,
  type ReactElement,
} from 'react';
import { useTranslation } from 'react-i18next';
import { Collapse, type MenuProps } from 'antd';
import { TrashBin } from '@gravity-ui/icons';

import { cx } from '../../../../../utils/cx';
import { Icon, IconButton } from '../../../../components';
import { PanelHeader } from '../panel-header';
import { NewItemContext } from '../new-item-tracker';

import { isPanelExpanded, setPanelExpanded } from './expanded-panels';
import { PanelMenuButton } from './panel-menu-button';
import { PanelExpand } from './panel-expand';

import * as inspectorStyles from '../../inspector.module.css';
import * as styles from './collapse-panel.module.css';

const ITEM_KEY = 'panel';

type ExpandIcon = (props: { isActive?: boolean }) => ReactElement;

export interface CollapsePanelProps {
  children: ReactElement | (ReactElement | null)[] | string | null;
  icon?: string;
  added?: boolean;
  title: string;
  onDelete?: (event: React.MouseEvent<HTMLElement>) => void;
  expandExtra?: ReactElement | ReactElement[];
  deletable?: boolean;
  defaultOpen?: boolean;
  persistKey?: string;
  className?: string;
  dataTestId?: string;
  getMenuItems?: () => MenuProps['items'];
}

export const CollapsePanel: FC<CollapsePanelProps> = ({
  children,
  title,
  icon,
  added,
  onDelete,
  expandExtra,
  deletable = true,
  defaultOpen,
  persistKey,
  className,
  dataTestId,
  getMenuItems,
}) => {
  const { t } = useTranslation();
  const isNewItem = useContext(NewItemContext);
  const [open, setOpen] = useState(
    () =>
      defaultOpen ??
      (isNewItem || (persistKey !== undefined && isPanelExpanded(persistKey))),
  );

  useEffect(() => {
    if (persistKey) {
      setPanelExpanded(persistKey, open);
    }
  }, []);

  const expandIcon = useCallback<ExpandIcon>(
    ({ isActive }) => (
      <PanelExpand isActive={isActive}>{expandExtra}</PanelExpand>
    ),
    [expandExtra],
  );

  const handleChange = useCallback(
    (keys: string | string[]): void => {
      const nextOpen = keys.includes(ITEM_KEY);
      setOpen(nextOpen);
      if (persistKey) {
        setPanelExpanded(persistKey, nextOpen);
      }
    },
    [persistKey],
  );

  const items = [
    {
      key: ITEM_KEY,
      label: (
        <PanelHeader
          title={title}
          icon={icon}
          status={added ? 'added' : undefined}
          dataTestId={dataTestId ? `${dataTestId}-header` : undefined}
        />
      ),
      children: (
        <NewItemContext.Provider value={false}>
          {children}
        </NewItemContext.Provider>
      ),
      extra:
        deletable || getMenuItems ? (
          <span
            className={styles.actions}
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.stopPropagation();
              }
            }}
          >
            {getMenuItems && (
              <PanelMenuButton
                label={t('inspector.overrideMenu', { title })}
                getItems={getMenuItems}
              />
            )}
            {deletable && (
              <IconButton
                aria-label={t('inspector.remove', { title })}
                className={styles.action}
                icon={<Icon icon={<TrashBin />} />}
                onClick={onDelete}
              />
            )}
          </span>
        ) : undefined,
      'data-testid': dataTestId,
    },
  ];

  return (
    <Collapse
      ghost
      className={className}
      classNames={{
        root: inspectorStyles.panel,
        header: cx(styles.header, getMenuItems && styles.overridden),
      }}
      styles={{
        header: { alignItems: 'center', borderRadius: 0 },
        icon: { marginInlineStart: 0, marginInlineEnd: '4px' },
        title: { minWidth: 0 },
        body: { paddingTop: 0, paddingLeft: '28px' },
      }}
      activeKey={open ? [ITEM_KEY] : []}
      onChange={handleChange}
      expandIcon={expandIcon}
      items={items}
    />
  );
};
