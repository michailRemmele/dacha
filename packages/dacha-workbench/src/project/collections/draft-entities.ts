import type { AssetDefinition, SceneDefinition } from 'dacha';
import type { Draft } from '../../store/store';
import type { DataValue } from '../../store/types';
import type { Published } from '../types';
import { Collection } from './collection';

/**
 * Shared edits for scenes and assets. Renaming preserves the ID used by
 * references.
 */
export abstract class DraftEntities<
  T extends SceneDefinition | AssetDefinition,
> extends Collection<T> {
  constructor(
    protected changes: Draft,
    private list: 'scenes' | 'assets',
  ) {
    super(
      () => changes.get([list]) as readonly Published<T>[],
      (item) => item.id,
      changes,
    );
  }

  protected append(item: T): string {
    this.changes.insert(
      [this.list, 'id:' + item.id],
      item as unknown as DataValue,
      this.all.length,
    );
    return item.id;
  }

  rename(id: string, name: string): void {
    this.get(id);
    this.changes.set([this.list, 'id:' + id, 'name'], name);
  }

  remove(id: string): void {
    this.changes.remove([this.list, 'id:' + id]);
  }
}
