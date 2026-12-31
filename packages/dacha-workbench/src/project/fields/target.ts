import type { Field, ScriptField, ScriptFieldKind } from 'dacha';

import type { ProjectSchemas } from '../../schema/project-schemas';
import type { Project } from '../project';
import { read } from './draft';
import { requireUniqueItem, type ItemKey } from './list';
import {
  readOptions,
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
  type Values,
} from './owner';

/** Describe the path from an owner to a form root, including the field rules at each level. */
export interface FieldPath {
  readonly owner: FieldOwner;
  readonly ownerFields: Field[];
  readonly steps: readonly FieldStep[];
}

/**
 * Identify a history target across views and list reorders. Include the owner,
 * field names, row IDs and script classes. Form rules can change independently.
 */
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
const findScript = (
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

/** Capture the class or positional list from the form's current value. */
export const createChild = (
  schemas: ProjectSchemas | undefined,
  path: FieldPath,
  parent: FieldStep | undefined,
  field: {
    name: string;
    value: unknown;
    fields?: Field[];
    key?: ItemKey;
    script?: { kind?: ScriptFieldKind };
  },
): { step: FieldStep; values: Values } => {
  const { name, value, fields = [], key, script } = field;
  const { entry } = selectEntry(value, key, value);
  if (!script) {
    const snapshot = typeof key === 'number' ? value : undefined;
    return { step: { name, fields, key, snapshot }, values: entry };
  }

  if (typeof entry.name !== 'string') {
    throw new Error('Expected script class name');
  }

  const kind = script.kind ?? findScript(schemas, path, parent, name)?.kind;
  return {
    step: { name, fields, key, script: { name: entry.name, kind } },
    values: readOptions(entry),
  };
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

/** Resolve the form root. Only edits collect the branch for writing back. */
export const resolveTarget = (
  project: Project,
  path: FieldPath,
  branch?: SelectedField[],
): FieldSnapshot => {
  const root = resolveFields(project, path.owner);
  if (!root) {
    throw new FieldResolutionError('Missing field owner');
  }

  if (!path.steps.length) {
    const { values, overrides, added } = root;
    return { values, overrides, added, schemas: project.schemas };
  }

  let { values } = root;
  let parent: FieldStep | undefined;

  for (const step of path.steps) {
    const declared = findScript(project.schemas, path, parent, step.name);
    checkStep(project.schemas, step, declared);

    const child = selectChild(read(values, step.name), step, requireUniqueItem);
    branch?.push(child);
    values = child.values;
    parent = step;
  }

  return { values, schemas: project.schemas };
};

/** Missing or ambiguous references expire. Errors in a local edit still reach the caller. */
export const findTarget = (
  project: Project,
  path: FieldPath,
  branch?: SelectedField[],
): FieldSnapshot | undefined => {
  try {
    return resolveTarget(project, path, branch);
  } catch (error) {
    if (!(error instanceof FieldResolutionError)) {
      throw error;
    }
  }
};

/**
 * Collect the levels needed to write an edit back to its owner. A missing
 * or ambiguous root skips the edit. Invalid local steps still throw.
 */
export const selectBranch = (
  project: Project,
  root: FieldPath,
  local: readonly FieldStep[],
): SelectedField[] | undefined => {
  const branch: SelectedField[] = [];
  const source = findTarget(project, root, branch);
  if (!source) {
    return;
  }

  let { values } = source;
  for (const step of local) {
    const child = selectChild(read(values, step.name), step);
    branch.push(child);
    values = child.values;
  }
  return branch;
};
