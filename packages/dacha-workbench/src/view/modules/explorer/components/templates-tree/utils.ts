import { getTemplateResolver } from '../../../../../utils/get-template-resolver';
import { parseActor } from '../tree/parse-actor';
import type { TemplateDefinition } from 'dacha';

import { ExplorerDataNode } from '../../../../../types/tree-node';
import { getExplorerKey } from '../tree/key';

export const parseTemplates = (
  templates: TemplateDefinition[],
): ExplorerDataNode[] =>
  templates.map((template) =>
    parseActor(getTemplateResolver(templates).resolveTemplate(template.id), [
      'templates',
    ]),
  );

export const getInspectedKey = (path?: string[]): string | undefined => {
  if (!path || path[0] !== 'templates') {
    return void '';
  }

  return getExplorerKey(path);
};

export const getSelectedPaths = (paths: string[][]): string[][] =>
  paths.filter((path) => path[0] === 'templates');
