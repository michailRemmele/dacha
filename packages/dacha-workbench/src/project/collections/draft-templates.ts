import type { InlineActorDefinition, TemplateDefinition } from 'dacha';

import type { Draft } from '../../store/store';
import type { DataValue } from '../../store/types';
import {
  createActorDefinition,
  createTemplateInstance,
} from '../actors/placement';
import { getUniqueName } from '../../utils/get-unique-name';
import { remapTemplateActorId } from '../actors/identity';
import {
  getPlacementIds,
  remapSceneReferences,
  resolveTemplateSource,
} from '../selection/create-template';
import type { ExplorerRef } from '../selection/references';
import { extractSceneOverrides } from '../actors/template-fields';
import type { Project } from '../project';
import { allocateCopy, allocateCopies } from '../copy';

import { Collection } from './collection';

/**
 * Creates definitions and variants. A copied definition keeps its local actor
 * IDs under a new template ID.
 */
export class DraftTemplates extends Collection<TemplateDefinition> {
  constructor(
    private changes: Draft,
    private readProject: () => Project,
  ) {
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

  /** Replace the selected declaration in place and redirect scene links in the same edit. */
  createFromActor(selection: readonly ExplorerRef[]): string {
    return this.changes.guard(() => {
      const project = this.readProject();
      const source = resolveTemplateSource(project, selection);
      if (!source) {
        throw new Error('Expected one local scene actor');
      }

      const template = allocateCopy<InlineActorDefinition>(
        source.declaration,
        this.all,
      );
      const { walker } = project.schemas;
      const ids = getPlacementIds(source);
      const overrides = extractSceneOverrides(
        template,
        walker,
        source.declaration.id,
        ids,
      );
      const instance = {
        id: source.declaration.id,
        name: source.declaration.name,
        templateId: template.id,
        overrides,
      };

      const id = this.append(template);
      this.changes.set(source.savedPath, instance as unknown as DataValue);
      remapSceneReferences(this.changes, source, walker, ids);

      return id;
    });
  }

  createVariant(id: string, name: string): string {
    return this.append({
      ...createTemplateInstance(this.get(id)),
      name: getUniqueName(name, this.all),
    });
  }

  copy(keys: readonly string[]): string[] {
    return this.changes.guard(() => {
      const { walker } = this.readProject().schemas;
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
