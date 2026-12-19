import type { Published } from '../../types';
import type { ActorOwner } from '../hierarchy';
import type { Draft } from '../../../store/store';

/**
 * Routes component writes to a complete local declaration or a partial
 * override. A component added on the instance takes precedence over an
 * inherited one.
 */
type ComponentStorage =
  | { kind: 'local' | 'added'; componentPath: string[]; fields: string[] }
  | {
      kind: 'inherited';
      overridePath: string[];
      fields: string[];
      overrides?: Readonly<Record<string, unknown>>;
    };

export function resolveComponentStorage(
  owner: Published<ActorOwner>,
  name: string,
): ComponentStorage {
  const { declaration, target } = owner;
  const savedPath = [...owner.savedPath];
  const selector = 'name:' + name;
  if (declaration.templateId === undefined) {
    const componentPath = savedPath.concat('components', selector);

    return {
      kind: 'local',
      componentPath,
      fields: componentPath.concat('config'),
    };
  }

  const overridePath = savedPath.concat('overrides', target);
  const override = Object.hasOwn(declaration.overrides, target)
    ? declaration.overrides[target]
    : undefined;
  if (override?.addedComponents?.some((item) => item.name === name)) {
    const componentPath = overridePath.concat('addedComponents', selector);

    return {
      kind: 'added',
      componentPath,
      fields: componentPath.concat('config'),
    };
  }

  const components = override?.components;
  return {
    kind: 'inherited',
    overrides:
      components && Object.hasOwn(components, name)
        ? components[name]
        : undefined,
    overridePath,
    fields: overridePath.concat('components', name),
  };
}

export function prepareComponentFields(
  edits: Pick<Draft, 'ensure'>,
  storage: ComponentStorage,
  name: string,
): void {
  if (storage.kind === 'inherited') {
    edits.ensure(storage.overridePath, {});
    edits.ensure(storage.overridePath.concat('components'), {});
    edits.ensure(storage.fields, {});
  } else if (storage.kind === 'local') {
    // A plain actor can receive its Transform entirely from engine defaults.
    edits.ensure(storage.componentPath.slice(0, -1), []);
    edits.ensure(storage.componentPath, { name, config: {} });
  }
}
