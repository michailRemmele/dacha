import type { Editor } from '../editor';
import { getByPath } from '../utils/get-by-path';

/** Read access for the remaining engine bootstrap clients. */
export class CommanderStore {
  constructor(readonly editor: Editor) {}

  get(path: string[]): unknown {
    return getByPath(this.editor.getSnapshot().game, path);
  }

  subscribe(listener: () => void): () => void {
    return this.editor.subscribe(listener);
  }
}
