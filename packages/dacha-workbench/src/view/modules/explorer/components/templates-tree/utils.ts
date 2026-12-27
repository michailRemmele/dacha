import type { Project } from '../../../../../project';
import { parseActor } from '../explorer-tree/parse-actor';
import type { ExplorerDataNode } from '../../../../../types/tree-node';

export const parseTemplates = (project: Project): ExplorerDataNode[] =>
  project.templates.all.map(({ id }) => {
    const tree = project.actors({ kind: 'template', id });
    return parseActor(tree, id);
  });
