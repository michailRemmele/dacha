import type { Field, ScriptField } from 'dacha';

import type { ProjectSchemas } from '../../schema/project-schemas';
import type { Project } from '../project';
import { read } from './draft';
import { requireUniqueItem } from './list';
import {
  selectChild,
  selectEntry,
  type FieldStep,
  type SelectedField,
} from './nested';
import {
  FieldResolutionError,
  resolveFields,
  type FieldOwner,
  type FieldSnapshot,
} from './owner';

/** Resolve a form root from its owner and retain the field rules at each level. */
export interface FieldPath {
  readonly owner: FieldOwner;
  readonly ownerFields: Field[];
  readonly steps: readonly FieldStep[];
}

export const targetKey = (
  owner: FieldOwner,
  steps: readonly FieldStep[] = [],
): string => {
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
  path: FieldPath,
  parent: FieldStep | undefined,
  name: string,
): ScriptField | undefined => {
  const { owner } = path;
  let declaration: { fields?: Field[] } | undefined;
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

  const fields = parent?.fields ?? path.ownerFields;
  const field =
    declaration?.fields?.find((field) => field.name === name) ??
    fields.find((field) => field.name === name);
  return field?.type === 'script' ? field : undefined;
};

const checkStep = (
  schemas: ProjectSchemas,
  step: FieldStep,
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
  branch: SelectedField[];
}

/** Check every step to the form root against the current project. */
export const resolveTarget = (
  project: Project,
  path: FieldPath,
): ResolvedTarget => {
  const root = resolveFields(project, path.owner);
  if (!root) {
    throw new FieldResolutionError('Missing field owner');
  }

  const { overrides, added } = root;
  let source: FieldSnapshot = {
    values: root.values,
    overrides,
    added,
    schemas: project.schemas,
  };
  const branch: SelectedField[] = [];
  let parent: FieldStep | undefined;

  for (const step of path.steps) {
    const declared = findScript(project.schemas, path, parent, step.name);
    checkStep(project.schemas, step, declared);

    const entry = selectEntry(read(source.values, step.name), step.key);
    if (entry.row) {
      requireUniqueItem(entry.row.items, entry.row.index);
    }

    const child = selectChild(entry, step);
    branch.push({ name: step.name, fields: step.fields, child });
    source = { values: child.values, schemas: project.schemas };
    parent = step;
  }

  return { source, branch };
};

/** Missing or ambiguous references expire. Errors in a local edit still reach the caller. */
export const findTarget = (
  project: Project,
  path: FieldPath,
): ResolvedTarget | undefined => {
  try {
    return resolveTarget(project, path);
  } catch (error) {
    if (!(error instanceof FieldResolutionError)) {
      throw error;
    }
  }
};

export const selectBranch = (
  target: ResolvedTarget,
  local: readonly FieldStep[],
): SelectedField[] => {
  let { values } = target.source;
  for (const step of local) {
    const entry = selectEntry(read(values, step.name), step.key, step.snapshot);
    const child = selectChild(entry, step);
    target.branch.push({ name: step.name, fields: step.fields, child });
    values = child.values;
  }
  return target.branch;
};
