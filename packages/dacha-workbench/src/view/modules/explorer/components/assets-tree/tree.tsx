import { useCallback, useContext, useMemo, FC } from 'react';
import { useTranslation } from 'react-i18next';

import { SchemasContext } from '../../../../providers';
import type { TreeContextMenuItems } from '../../../../../types/tree-node';
import { useEditor, useProject } from '../../../../hooks';
import { Tree } from '../tree';

import { parseAssets } from './utils';

export const AssetsTree: FC = () => {
  const assets = useProject((project) => project.assets.all);

  const { t } = useTranslation();
  const editor = useEditor();
  const schemas = useContext(SchemasContext);
  const treeData = useMemo(
    () => parseAssets(assets, schemas.assets),
    [assets, schemas.assets],
  );

  const getContextMenuItems = useCallback<TreeContextMenuItems>(
    (node) => {
      if (node?.selectable !== false) {
        return [];
      }

      const kind = schemas.assets.find(
        (entry) => node.key === 'kind:' + entry.name,
      );

      return kind
        ? [
            {
              key: 'add',
              label: t('explorer.assets.actionBar.addAsset.button.title'),
              onClick: (): void =>
                editor.execute((project) =>
                  project.assets.create(kind.name, kind.schema.fields ?? []),
                ),
            },
          ]
        : [];
    },
    [schemas.assets, editor, t],
  );

  return (
    <Tree
      getContextMenuItems={getContextMenuItems}
      treeData={treeData}
      persistentStorageKey="explorer.tab.assets"
    />
  );
};
