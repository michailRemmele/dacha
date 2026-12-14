import { useCallback, useContext, useMemo, FC } from 'react';
import type { AssetDefinition } from 'dacha';

import {
  InspectedEntityContext,
  SchemasContext,
  EntitySelectionContext,
} from '../../../../providers';
import { useTranslation } from 'react-i18next';
import type { TreeContextMenuItems } from '../../../../../types/tree-node';
import { addAsset } from '../../../../commands/assets';
import { useCommander, useConfig } from '../../../../hooks';
import { Tree } from '../tree';

import { parseAssets, getInspectedKey, getSelectedPaths } from './utils';

export const AssetsTree: FC = () => {
  const { path: inspectedEntityPath } = useContext(InspectedEntityContext);
  const { paths: selectedEntitiesPaths } = useContext(EntitySelectionContext);

  const assets = useConfig('assets') as AssetDefinition[];
  const treeData = useMemo(() => parseAssets(assets), [assets]);

  const { t } = useTranslation();
  const { dispatch } = useCommander();
  const schemas = useContext(SchemasContext);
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
              onClick: (): void => dispatch(addAsset(kind.name, kind.schema)),
            },
          ]
        : [];
    },
    [schemas.assets, dispatch, t],
  );

  return (
    <Tree
      getContextMenuItems={getContextMenuItems}
      treeData={treeData}
      inspectedKey={getInspectedKey(inspectedEntityPath)}
      selectedPaths={getSelectedPaths(selectedEntitiesPaths)}
      persistentStorageKey="explorer.tab.assets"
    />
  );
};
