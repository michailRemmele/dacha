export const getActorRootPath = (path?: string[]): string[] | undefined => {
  if (path?.[0] === 'templates' && path[1]) return path.slice(0, 2);
  if (path?.[0] === 'scenes' && path[2] === 'actors' && path[3])
    return path.slice(0, 4);
  return undefined;
};
