export const getUniqueName = (
  oldName: string,
  destination: readonly { name: string }[],
): string => {
  const names = new Set(destination.map((entity) => entity.name));

  if (!names.has(oldName)) {
    return oldName;
  }

  const suffix = oldName.match(/ (\d+)$/);
  const baseName = suffix ? oldName.slice(0, suffix.index) : oldName;
  let index = suffix ? BigInt(suffix[1]) + BigInt(1) : BigInt(2);

  while (names.has(`${baseName} ${index}`)) {
    index++;
  }

  return `${baseName} ${index}`;
};
