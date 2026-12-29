// Loading the built-in widget views requires the Electron renderer.
jest.mock('../../schema/builtins', () => ({
  BUILTIN_CANDIDATES: [],
  builtinViews: {},
}));

import { collectSchemas } from '../../schema/collect-schemas';
import { ProjectSchemas } from '../../schema/project-schemas';

export const createTestSchemas = (
  classes: Record<string, unknown>,
): ProjectSchemas => new ProjectSchemas(collectSchemas([classes]));
