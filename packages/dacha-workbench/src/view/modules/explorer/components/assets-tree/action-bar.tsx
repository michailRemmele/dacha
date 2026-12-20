import { useContext, useMemo, FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Dropdown } from 'antd';
import { FilePlus } from '@gravity-ui/icons';

import * as styles from '../../explorer.module.css';
import { useEditor } from '../../../../hooks';
import { SchemasContext } from '../../../../providers';
import { formatWidgetName } from '../../../../../utils/format-widget-name';
import { Icon, IconButton } from '../../../../components';

import { getAssetIcon } from './utils';

export const ActionBar: FC = () => {
  const { t } = useTranslation();
  const editor = useEditor();
  const { assets } = useContext(SchemasContext);

  const items = useMemo(
    () =>
      assets.map((entry) => ({
        key: entry.name,
        label: formatWidgetName(entry.name),
        onClick: (): void =>
          editor.execute((project) =>
            project.assets.create(entry.name, entry.schema.fields ?? []),
          ),
        icon: getAssetIcon(entry.schema.icon),
      })),
    [assets, editor],
  );

  return (
    <header className={styles.actionBar}>
      <Dropdown menu={{ items }} trigger={['click']}>
        <IconButton
          icon={<Icon icon={<FilePlus />} />}
          title={t('explorer.assets.actionBar.addAsset.button.title')}
        />
      </Dropdown>
    </header>
  );
};
