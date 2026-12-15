import { MOVE } from '../../command-types';
import { arraysEqual } from '../../utils/arrays-equal';
import { setValue } from './base/set';
import { ActorEdits } from '../../actor-config/edit-list';
import type { ThunkFn } from '../hooks/use-commander';

export const appendHierarchyValues =
  (path: string[], values: unknown[]): ThunkFn =>
  (dispatch, read) => {
    const edits = new ActorEdits(read);
    edits.append(path, values);
    for (const command of edits.commands) {
      dispatch(command);
    }
  };

export const moveHierarchyValues =
  (
    paths: string[][],
    path: string[],
    values: { id: string; name: string }[],
  ): ThunkFn =>
  (dispatch, read) => {
    const list = read(path);
    const edits = new ActorEdits(read);
    edits.ensureList(path);
    for (const command of edits.commands) {
      dispatch(command);
    }
    const leaving = paths.filter((source) =>
      arraysEqual(source.slice(0, -1), path),
    );
    const index = Array.isArray(list) ? list.length - leaving.length : 0;
    dispatch({ command: MOVE, options: { paths, path, index } });
    for (const { id, name } of values) {
      dispatch(setValue(path.concat('id:' + id, 'name'), name));
    }
  };
