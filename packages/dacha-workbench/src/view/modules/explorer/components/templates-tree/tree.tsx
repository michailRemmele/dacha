import { useMemo, FC } from 'react';

import { useProject } from '../../../../hooks';
import { ExplorerTree } from '../explorer-tree';

import { parseTemplates } from './utils';

export const TemplatesTree: FC = () => {
  const project = useProject(
    (snapshot) => snapshot,
    (a, b) => a.templates.all === b.templates.all,
  );
  const treeData = useMemo(() => parseTemplates(project), [project]);

  return <ExplorerTree treeData={treeData} section="templates" draggable />;
};
