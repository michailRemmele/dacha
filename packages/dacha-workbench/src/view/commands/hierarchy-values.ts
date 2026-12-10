import { ActorEdits } from '../../actor-config/edit-list';
import type { ThunkFn } from '../hooks/use-commander';

export const appendHierarchyValues =
  (path: string[], values: unknown[], isEffect = false): ThunkFn =>
  (dispatch, read) => {
    const edits = new ActorEdits(read);
    edits.append(path, values);
    for (const command of edits.toGroupedCommands(isEffect)) {
      dispatch(command);
    }
  };
