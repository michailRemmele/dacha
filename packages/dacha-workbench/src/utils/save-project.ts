import type { World } from 'dacha';
import type { Editor } from '../editor';
import { EventType } from '../events';

/** The preload writes synchronously. Clear the dirty flag before the next edit. */
export function saveProject(editor: Editor, world: World): void {
  window.electron.saveGameDefinition(editor.getSnapshot().game);
  world.dispatchEventImmediately(EventType.ProjectSaved);
}
