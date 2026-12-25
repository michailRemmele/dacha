import type { Editor } from '..';
import type { Project } from '../../project';

/**
 * Start at the last snapshot. The second cycle exercises inverses built during Redo.
 * Use value equality because an override named "constructor" is ordinary project data.
 */
export const expectHistoryRoundTrip = (
  editor: Editor,
  snapshots: readonly Project[],
): void => {
  for (let cycle = 0; cycle < 2; cycle++) {
    for (let index = snapshots.length - 2; index >= 0; index--) {
      editor.undo();
      expect(editor.getSnapshot().game).toEqual(snapshots[index].game);
    }

    for (let index = 1; index < snapshots.length; index++) {
      editor.redo();
      expect(editor.getSnapshot().game).toEqual(snapshots[index].game);
    }
  }
};
