import type { ScriptField } from 'dacha';

import type { ProjectSchemas } from '../../schema/project-schemas';
import type { WidgetSchema } from '../../types/widget-schema';
import type { Project } from '../project';
import { read, type FieldDraft } from './draft';
import { editChild, selectChild, selectEntry, type Step } from './nested';
import {
  FieldResolutionError,
  type FieldOwner,
  type FieldSnapshot,
  type Values,
} from './owner';

export interface Binding {
  owner: FieldOwner;
  schema: WidgetSchema;
  steps: Step[];
  context?: Values;
}

export const targetKey = (owner: FieldOwner, steps: Step[] = []): string => {
  let root: string[];
  if (owner.kind === 'component') {
    const { context, id } = owner.actor;
    root = [owner.kind, context.kind, context.id, id, owner.name];
  } else if (owner.kind === 'asset') {
    root = [owner.kind, owner.assetKind, owner.id];
  } else {
    root = [owner.kind, owner.name];
  }

  const path = steps.map(({ name, key, script }) => {
    if (script) {
      return ['script', name, script.kind, script.name, key];
    }

    return key === undefined ? ['object', name] : ['item', name, key];
  });

  return JSON.stringify([root, ...path]);
};

/** Check the owning class even if the form only describes some of its fields. */
export const findScript = (
  schemas: ProjectSchemas | undefined,
  { owner, schema }: Binding,
  parent: Step | undefined,
  name: string,
): ScriptField | undefined => {
  let declaration: WidgetSchema | undefined;
  if (parent) {
    const script = parent.script;
    if (script?.kind) {
      declaration = schemas?.find(script.kind, script.name);
    }
  } else if (owner.kind === 'asset') {
    declaration = schemas?.find('asset', owner.assetKind);
  } else if (owner.kind !== 'setting') {
    declaration = schemas?.find(owner.kind, owner.name);
  }

  const field =
    declaration?.fields?.find((field) => field.name === name) ??
    (parent?.schema ?? schema).fields?.find((field) => field.name === name);
  return field?.type === 'script' ? field : undefined;
};

const checkStep = (
  schemas: ProjectSchemas,
  step: Step,
  declared?: ScriptField,
): void => {
  const { name, key, script } = step;
  if (declared && (!script || !!declared.multiple !== (key !== undefined))) {
    const method = declared.multiple ? 'script(schema, id)' : 'script(schema)';
    throw new FieldResolutionError('Open ' + name + ' with ' + method);
  }

  if (key !== undefined && typeof key !== 'string') {
    throw new FieldResolutionError(
      'Use item(id) with a unique string ID or open the parent.',
    );
  }

  if (script) {
    if (!script.kind || (declared && script.kind !== declared.kind)) {
      throw new FieldResolutionError(
        'Cannot determine script kind for ' +
          name +
          '. Declare the kind or use a matching Field control.',
      );
    }
    if (!schemas.find(script.kind, script.name)) {
      throw new FieldResolutionError(
        'Missing ' + script.kind + ' schema for ' + script.name,
      );
    }
  }
};

interface ResolvedTarget {
  source: FieldSnapshot;
  edit(root: FieldDraft, action: (draft: FieldDraft) => void): void;
}

/** Validate the whole path before the caller runs an action on the current draft. */
export const resolveTarget = (
  project: Project,
  binding: Binding,
): ResolvedTarget => {
  const root = project.findFields(binding.owner);
  if (!root) {
    throw new FieldResolutionError('Missing field owner');
  }

  let target: ResolvedTarget = {
    source: root,
    edit: (draft, action) => action(draft),
  };
  let previous: Step | undefined;

  for (const step of binding.steps) {
    const declared = findScript(project.schemas, binding, previous, step.name);
    checkStep(project.schemas, step, declared);

    const parent = target;
    const entry = selectEntry(
      read(parent.source.values, step.name),
      step.key,
      undefined,
      true,
    );
    const child = selectChild(entry, step);
    target = {
      source: { values: child.values, schemas: project.schemas },
      edit: (draft, action): void =>
        parent.edit(draft, (field) => editChild(field, step, child, action)),
    };
    previous = step;
  }

  return target;
};
