import type { Editor, HistoryContext } from '.';
import type { Project } from '../project';
import { bindFields, type Fields, type FieldTarget } from './widget-fields';

/**
 * Authorize edits and history commands for one opening. Reopening the same
 * target reuses its history key and creates a fresh set of handlers.
 */
export class WidgetEditor {
  private readonly schemas;
  private readonly history: HistoryContext;
  private target?: FieldTarget;

  constructor(
    private readonly editor: Editor,
    target: FieldTarget,
  ) {
    this.schemas = editor.getSnapshot().schemas;
    this.history = { key: target.key };
    this.target = target;
  }

  /** Accept form changes only after React commits this rendering of the same target. */
  update(target: FieldTarget): void {
    if (this.target?.key === target.key) {
      this.target = target;
    }
  }

  /** Allow a command only while the opening, project schemas and path are still valid. */
  getHistory(): HistoryContext | undefined {
    const project = this.editor.getSnapshot();
    if (
      this.target &&
      project.schemas === this.schemas &&
      project.findFields(this.target.path)
    ) {
      return this.history;
    }
  }

  /**
   * Read the proposed form for this render without changing saved handlers.
   * Return undefined if the window can no longer display its original target.
   */
  getFields(project: Project, target = this.target): Fields | undefined {
    if (
      !target ||
      target.key !== this.target?.key ||
      project.schemas !== this.schemas
    ) {
      return;
    }

    const source = project.findFields(target.path);
    if (!source) {
      return;
    }

    return bindFields(source, target, () => {
      // Saved handlers use the last form accepted by this opening.
      if (this.target) {
        return {
          editor: this.editor,
          path: this.target.path,
          history: this.history,
        };
      }
    });
  }

  /** Revoke all handlers synchronously. Only the first close may dismiss the window. */
  close(): boolean {
    if (!this.target) {
      return false;
    }

    this.target = undefined;
    return true;
  }
}
