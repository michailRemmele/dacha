import { createContext } from 'react';

import type { Command } from '../../hooks/use-commander';

export interface InspectorConfig {
  get(path: string[]): unknown;
  toStoreCommands(command: Command): Command[];
}

export const InspectorConfigContext = createContext<
  InspectorConfig | undefined
>(undefined);
