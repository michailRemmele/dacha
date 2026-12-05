import { getIdByPath } from '../../../../../utils/entity-paths/get-id-by-path';

// Actor IDs are unique within their scene or source template.
export const getExplorerKey = (path: string[]): string => {
  if (path[0] === 'assets') return getIdByPath(path);
  return JSON.stringify(path.length === 2 ? [path[1]] : [path[1], path.at(-1)]);
};
