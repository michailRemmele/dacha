import { useContext } from 'react';

import { EngineContext } from '../../providers';
import type { Extension } from '../../../types/extension';

export const useExtension = (): Extension => {
  const world = useContext(EngineContext)?.world;

  return world?.data.extension as Extension;
};
