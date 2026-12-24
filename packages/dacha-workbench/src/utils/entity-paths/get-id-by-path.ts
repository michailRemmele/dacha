export const getIdByPath = (path: string[]): string => path.at(-1)?.slice(3) as string
