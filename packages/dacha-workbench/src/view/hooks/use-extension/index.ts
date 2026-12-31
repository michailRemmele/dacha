import { useContext } from 'react';

import { EngineContext } from '../../providers';
import type { Extension } from '../../../types/extension';

/**
 * Read the loaded game extension from a widget in Inspector or its editor.
 * Use the current result on each render. Reloading the extension can replace
 * its event names, translations and modules.
 *
 * @category Extension & Context
 */
export const useExtension = (): Extension => {
  const world = useContext(EngineContext)?.world;

  return world?.data.extension as Extension;
};
