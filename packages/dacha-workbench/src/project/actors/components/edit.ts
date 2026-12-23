import { Transform, type Field } from 'dacha';
import type { Draft } from '../../../store/store';
import type { DataValue } from '../../../store/types';
import { buildInitialState } from '../../../schema/initial-state';
import type { ActorBinding } from '../hierarchy';
import { resolveComponentStorage } from './storage';

export function canRemoveComponent(name: string): boolean {
  return name !== Transform.componentName;
}

/** Structural edits keep the current component, including changes made in a modal, across undo and redo. */
export class DraftComponents {
  constructor(
    private draft: Draft,
    private resolve: () => ActorBinding,
  ) {}

  add(name: string, fields: Field[]): void {
    this.draft.guard(() => {
      const { owner, actor } = this.resolve();
      if (actor.components.some((component) => component.name === name)) {
        throw new Error('Duplicate component ' + name);
      }
      let list = owner.savedPath.concat('components');
      if (owner.declaration.templateId !== undefined) {
        const override = owner.savedPath.concat('overrides', owner.target);
        this.draft.ensure(override, {});
        list = override.concat('addedComponents');
      }
      this.draft.ensure(list, []);
      const index = (this.draft.get(list) as unknown[]).length;
      this.draft.insert(
        list.concat('name:' + name),
        { name, config: buildInitialState(fields) } as DataValue,
        index,
      );
    });
  }

  remove(name: string): void {
    this.draft.guard(() => {
      const { owner, actor } = this.resolve();
      if (
        !canRemoveComponent(name) ||
        !actor.components.some((component) => component.name === name)
      ) {
        throw new Error('Cannot remove ' + name);
      }
      const storage = resolveComponentStorage(owner, name);
      if (storage.kind !== 'inherited') {
        this.draft.remove(storage.componentPath);
        return;
      }
      this.draft.ensure(storage.overridePath, {});
      const path = storage.overridePath.concat('removedComponents');
      const names = (this.draft.find(path) as string[] | undefined) ?? [];
      this.draft.set(path, [...names, name]);
    });
  }

  restore(name: string): void {
    this.draft.guard(() => {
      const binding = this.resolve();
      if (!binding.removedComponents.includes(name)) {
        throw new Error('Cannot restore ' + name);
      }
      const { owner } = binding;
      const path = owner.savedPath.concat(
        'overrides',
        owner.target,
        'removedComponents',
      );
      this.draft.set(
        path,
        (this.draft.get(path) as string[]).filter((item) => item !== name),
      );
      if (
        !this.resolve().actor.components.some(
          (component) => component.name === name,
        )
      ) {
        throw new Error('Missing component ' + name);
      }
    });
  }
}
