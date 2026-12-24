import type { Field, SystemConfig } from 'dacha';
import { buildInitialState } from '../../schema/initial-state';
import type { Draft } from '../../store/store';
import type { DataValue } from '../../store/types';
import { Collection } from './collection';

/**
 * System names identify entries. List order determines execution order.
 */
export class DraftSystems extends Collection<SystemConfig> {
  constructor(private changes: Draft) {
    super(
      () => changes.get(['systems']) as SystemConfig[],
      (item) => item.name,
      changes,
    );
  }

  add(name: string, fields: Field[]): void {
    this.changes.insert(
      ['systems', 'name:' + name],
      { name, options: buildInitialState(fields) } as DataValue,
      this.all.length,
    );
  }

  remove(name: string): void {
    this.changes.remove(['systems', 'name:' + name]);
  }

  move(name: string, index: number): void {
    this.get(name);
    if (this.all[index]?.name !== name) {
      this.changes.move([['systems', 'name:' + name]], ['systems'], index);
    }
  }
}
