import { getTemplateResolver } from '../../../../../utils/get-template-resolver';
import { parseActor } from '../tree/parse-actor';
import type { TemplateConfig } from 'dacha';

import { ExplorerDataNode } from '../../../../../types/tree-node';
import { getExplorerKey } from '../tree/key';

export const parseTemplates = (
  templates: TemplateConfig[],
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
