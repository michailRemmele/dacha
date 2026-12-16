import type { TemplateDefinition } from 'dacha';

import type { Published } from '../../../../../project/types';
import { resolveDefinition } from '../../../../../project/actors/hierarchy';
import { parseActor } from '../tree/parse-actor';
import type { ExplorerDataNode } from '../../../../../types/tree-node';

export function parseTemplates(
  templates: Published<TemplateDefinition[]>,
): ExplorerDataNode[] {
  return templates.map((source) => {
    const tree = resolveDefinition(source, templates);
    return parseActor(tree.roots[0], tree.context);
  });
}
