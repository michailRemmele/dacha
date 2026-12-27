export const getDuplicateNames = (
  entries: readonly { name: string }[],
): Set<string> => {
  const names = new Set<string>();
  const duplicates = new Set<string>();
  for (const { name } of entries) {
    if (names.has(name)) {
      duplicates.add(name);
    }
    names.add(name);
  }
  return duplicates;
};
