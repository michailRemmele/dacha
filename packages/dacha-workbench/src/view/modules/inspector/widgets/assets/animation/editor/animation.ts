import { useContext, useMemo } from 'react';
import type { Fields } from '../../../../../../../project/fields';
import { getByPath } from '../../../../../../../utils/get-by-path';
import { AnimationEditorContext } from './providers';
import { editEntries } from './entries';

/** Selection paths are relative to the machine. Only states and initialState are project fields. */
export function useAnimationValue(path?: string[]): unknown {
  const { fields } = useContext(AnimationEditorContext);
  return path && getByPath(fields.values, path);
}

export function useAnimationFields(path: string[]): Fields {
  let { fields } = useContext(AnimationEditorContext);
  for (let i = 0; i < path.length; i++) {
    const field = fields.get(path[i]);
    if (path[i + 1]?.startsWith('id:')) {
      i += 1;
      fields = field.item(path[i].slice(3));
    } else {
      fields = field.object();
    }
  }
  return fields;
}

interface ListActions {
  onCopyTo(source: string[][], target: string[]): void;
  onMoveTo(source: string[][], target: string[]): void;
  onRemove(paths: string[][]): void;
}

export function useListActions(): ListActions {
  const { fields } = useContext(AnimationEditorContext);
  return useMemo(
    () => ({
      onCopyTo: (source: string[][], target: string[]) =>
        editEntries(fields, source, { kind: 'copy', destination: target }),
      onMoveTo: (source: string[][], target: string[]) =>
        editEntries(fields, source, { kind: 'move', destination: target }),
      onRemove: (paths: string[][]) =>
        editEntries(fields, paths, { kind: 'remove' }),
    }),
    [fields],
  );
}
