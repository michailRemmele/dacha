import { persistentStorage } from '../persistent-storage';
import type { Editor } from '../editor';
import type { ExplorerRef } from '../project';
import { hasEntity } from '../project/selection/references';

export const selectionKey = 'entitySelection.v2';
export const inspectedKey = 'inspectedEntity.v2';

export function getSavedEntitySelection(editor: Editor): ExplorerRef[] {
  const refs = persistentStorage.get<ExplorerRef[]>(selectionKey, []);
  return refs.filter((ref) => hasEntity(editor.getSnapshot(), ref));
}

export function getSavedInspectedEntity(
  editor: Editor,
): ExplorerRef | undefined {
  const ref = persistentStorage.get<ExplorerRef | undefined>(inspectedKey);
  if (ref && hasEntity(editor.getSnapshot(), ref)) {
    return ref;
  }
}
