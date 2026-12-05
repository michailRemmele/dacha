import { createContext } from 'react';

interface ConfigReader {
  handles(path: string[]): boolean;
  get(path: string[]): unknown;
}

export const ConfigReaderContext = createContext<ConfigReader | undefined>(
  undefined,
);
