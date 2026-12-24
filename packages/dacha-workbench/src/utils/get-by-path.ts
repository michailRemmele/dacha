const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const findIndexByKey = (
  data: readonly unknown[],
  key: string,
): number => {
  const delimiterIndex = key.indexOf(':');

  if (delimiterIndex === -1) {
    const index = Number(key);
    return Number.isInteger(index) && index >= 0 && index < data.length
      ? index
      : -1;
  }

  const name = key.slice(0, delimiterIndex);
  const value = key.slice(delimiterIndex + 1);

  return data.findIndex((item) => isObject(item) && item[name] === value);
};

export const getByPath = (data: unknown, path: readonly string[]): unknown => {
  let value = data;
  for (const key of path) {
    if (Array.isArray(value)) {
      const index = findIndexByKey(value, key);
      if (index === -1) return undefined;
      value = value[index];
    } else if (isObject(value)) {
      if (!Object.hasOwn(value, key)) return undefined;
      value = value[key];
    } else {
      return undefined;
    }
  }
  return value;
};
