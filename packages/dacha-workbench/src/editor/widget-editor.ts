import type { Editor, HistoryContext } from '.';
import type { Project } from '../project';
import { bindFields, type Fields, type FieldTarget } from './widget-fields';

/** One opening owns its history and writes until close or loss of the target. */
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

  getHistory(): HistoryContext | undefined {
    const project = this.editor.getSnapshot();
    if (
      this.target &&
      project.schemas === this.schemas &&
      project.findFields(this.target.ref, this.target.schemas)
    ) {
      return this.history;
    }
  }

  getFields(project: Project, target = this.target): Fields | undefined {
    if (
      !target ||
      target.key !== this.target?.key ||
      project.schemas !== this.schemas
    ) {
      return;
    }

    const source = project.findFields(target.ref, target.schemas);
    if (!source) {
      return;
    }

    return bindFields(source, target, (path, action) => {
      // A retained handler belongs to this opening, but its form may have changed.
      const current = this.target;
      if (!current || this.editor.getSnapshot().schemas !== this.schemas) {
        return;
      }

      return this.editor.execute(
        (draft) => draft.editFields(current.ref, current.schemas, action, path),
        this.history,
      );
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
