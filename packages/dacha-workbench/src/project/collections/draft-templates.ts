import type { TemplateDefinition, ReferenceWalker } from 'dacha';

import type { Draft } from '../../store/store';
import type { DataValue } from '../../store/types';
import {
  createActorDefinition,
  createTemplateInstance,
} from '../actors/placement';
import { getUniqueName } from '../../utils/get-unique-name';
import { remapTemplateActorId } from '../actors/identity';
import { allocateCopies } from '../copy';

import { Collection } from './collection';

/**
 * Creates definitions and variants. A copied definition keeps its local actor
 * IDs under a new template ID.
 */
export class DraftTemplates extends Collection<TemplateDefinition> {
  constructor(private changes: Draft) {
    super(
      () => changes.get(['templates']) as TemplateDefinition[],
      (item) => item.id,
      changes,
    );
  }

  private append(item: TemplateDefinition): string {
    this.changes.insert(
      ['templates', 'id:' + item.id],
      item as unknown as DataValue,
      this.all.length,
    );

    return item.id;
  }

  create(name: string): string {
    return this.append(createActorDefinition(getUniqueName(name, this.all)));
  }

  createVariant(id: string, name: string): string {
    return this.append({
      ...createTemplateInstance(this.get(id)),
      name: getUniqueName(name, this.all),
    });
  }

  copy(keys: readonly string[], walker: ReferenceWalker): string[] {
    return this.changes.guard(() => {
      const { copies, ids } = allocateCopies<TemplateDefinition>(
        keys.map((id) => this.get(id)),
        this.all,
      );

      for (const [index, copy] of copies.entries()) {
        const source = keys[index];
        walker.visit({ templates: [copy] }, ({ type, id }) => {
          if (type === 'template') {
            return ids.get(id);
          }

          if (type === 'actor') {
            return remapTemplateActorId(id, source, copy.id);
          }
        });
      }

      return copies.map((item) => this.append(item));
    });
  }
}
