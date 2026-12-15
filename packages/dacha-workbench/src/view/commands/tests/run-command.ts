import { executeThunk } from '../../hooks/use-commander/execute-thunk';
import type { CommanderStore } from '../../../store';
import { createTestStore } from '../../../store/tests/create-test-store';
import { ROOT_SCOPE } from '../../../consts/scopes';
import type { CommandContext, ThunkFn } from '../../hooks/use-commander';

export const runCommand = (
  data: object,
  command: ThunkFn,
  context = {} as CommandContext,
): CommanderStore => {
  const store = createTestStore(data);

  executeThunk(store, ROOT_SCOPE, command, context);
  return store;
};
