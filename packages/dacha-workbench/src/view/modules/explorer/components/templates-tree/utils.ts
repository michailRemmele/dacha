import type { Project } from '../../../../../project';
import { parseActor } from '../tree/parse-actor';
import type { ExplorerDataNode } from '../../../../../types/tree-node';

export function parseTemplates(project: Project): ExplorerDataNode[] {
  return project.templates.all.map(({ id }) => {
    const tree = project.actors({ kind: 'template', id });
    return parseActor(tree.roots[0], tree.context);
  });
}
