import { createContext } from 'react';
import type { ExplorerRef } from '../../../project';

export const InspectedEntityContext = createContext<ExplorerRef | undefined>(
  undefined,
);
