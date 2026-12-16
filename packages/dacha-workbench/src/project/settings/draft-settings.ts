import type { GlobalOption } from 'dacha';
import type { Draft } from '../../store/store';
import type { DataValue } from '../../store/types';
import { Collection } from '../collections/collection';
import { DraftPhysicsSettings } from './draft-physics-settings';

/**
 * Edits global options by group. Use `physics` for changes that must also
 * update the collision matrix.
 */
export class DraftSettings extends Collection<GlobalOption> {
  readonly physics = new DraftPhysicsSettings(this);

  constructor(private changes: Draft) {
    super(
      () => changes.get(['globalOptions']) as GlobalOption[],
      (item) => item.name,
      changes,
    );
  }

  update(name: string, values: Record<string, unknown>): void {
    this.get(name);
    for (const [field, value] of Object.entries(values)) {
      this.changes.set(
        ['globalOptions', 'name:' + name, 'options', field],
        value as DataValue,
      );
    }
  }

  removeItem(group: string, field: string, id: string): void {
    this.changes.remove([
      'globalOptions',
      'name:' + group,
      'options',
      field,
      'id:' + id,
    ]);
  }
}
