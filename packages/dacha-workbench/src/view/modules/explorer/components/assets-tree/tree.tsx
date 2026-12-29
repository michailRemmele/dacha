import { useContext, useMemo, type FC } from 'react';

import { SchemasContext } from '../../../../providers';
import { useProject } from '../../../../hooks';
import { ExplorerTree } from '../explorer-tree';

import { parseAssets } from './utils';

export const AssetsTree: FC = () => {
  const assets = useProject((project) => project.assets.all);
  const schemas = useContext(SchemasContext);
  const treeData = useMemo(
    () => parseAssets(assets, schemas.assets),
    [assets, schemas.assets],
  );

  return <ExplorerTree treeData={treeData} section="assets" />;
};
