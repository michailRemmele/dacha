import type {
  GameDefinition,
  ActorDefinition,
  ComponentConfig,
  GlobalOption,
  SystemConfig,
  AssetDefinition,
  Field,
  ScriptFieldKind,
} from 'dacha';

import { visitDeclarations } from '../project/actors/declarations';
import type { WidgetSchema } from '../types/widget-schema';

import { fillMissingFields, buildInitialState } from './initial-state';

export interface ReconcileFix {
  path: string[];
  value: unknown;
}

export interface ReconcileSchemas {
  components: Record<string, WidgetSchema>;
  systems: Record<string, WidgetSchema>;
  globalOptions: Record<string, WidgetSchema>;
  scripts: Record<ScriptFieldKind, Record<string, WidgetSchema>>;
  assets: Record<string, WidgetSchema>;
}

interface ScriptEntry {
  id?: string;
  name: string;
  options?: Record<string, unknown>;
}

const reconcileFields = (
  value: Record<string, unknown>,
  fields: Field[],
  path: string[],
  schemas: ReconcileSchemas,
  fixes: ReconcileFix[],
): void => {
  const filled = fillMissingFields(value, fields);
  if (filled !== value) {
    fixes.push({ path, value: filled });
  }

  reconcileScripts(filled, fields, path, schemas, fixes);
};

const reconcileScripts = (
  values: Record<string, unknown>,
  fields: Field[],
  path: string[],
  schemas: ReconcileSchemas,
  fixes: ReconcileFix[],
): void => {
  fields.forEach((field) => {
    if (field.type !== 'script') {
      return;
    }

    const reconcileEntry = (
      entry: ScriptEntry | null | undefined,
      entryPath: string[],
    ): void => {
      const entryFields = entry
        ? schemas.scripts[field.kind][entry.name]?.fields
        : undefined;
      if (!entry || !entryFields) {
        return;
      }
      reconcileFields(
        entry.options ?? {},
        entryFields,
        entryPath,
        schemas,
        fixes,
      );
    };

    if (field.multiple) {
      const entries = values[field.name];
      if (!Array.isArray(entries)) {
        return;
      }
      entries.forEach((entry: ScriptEntry, index) => {
        if (!entry) {
          return;
        }
        reconcileEntry(entry, [
          ...path,
          field.name,
          entry.id === undefined ? String(index) : 'id:' + entry.id,
          'options',
        ]);
      });
    } else {
      reconcileEntry(values[field.name] as ScriptEntry | null | undefined, [
        ...path,
        field.name,
        'options',
      ]);
    }
  });
};

const reconcileGlobalOptions = (
  globalOptions: GlobalOption[],
  schemas: ReconcileSchemas,
  fixes: ReconcileFix[],
): void => {
  const schemaNames = Object.keys(schemas.globalOptions);

  const missingGroups: GlobalOption[] = [];
  schemaNames.forEach((name) => {
    const schema = schemas.globalOptions[name];
    if (!schema.fields) {
      return;
    }
    if (globalOptions.some((entry) => entry.name === name)) {
      return;
    }
    missingGroups.push({ name, options: buildInitialState(schema.fields) });
  });

  if (missingGroups.length > 0) {
    fixes.push({
      path: ['globalOptions'],
      value: [...globalOptions, ...missingGroups],
    });
  }

  schemaNames.forEach((name) => {
    const schema = schemas.globalOptions[name];
    if (!schema.fields) {
      return;
    }
    const group = globalOptions.find((entry) => entry.name === name);
    if (group === undefined) {
      return;
    }
    reconcileFields(
      group.options ?? {},
      schema.fields,
      ['globalOptions', `name:${name}`, 'options'],
      schemas,
      fixes,
    );
  });
};

const reconcileSystems = (
  systems: SystemConfig[],
  schemas: ReconcileSchemas,
  fixes: ReconcileFix[],
): void => {
  systems.forEach((system) => {
    const fields = schemas.systems[system.name]?.fields;
    if (!fields) {
      return;
    }
    reconcileFields(
      system.options ?? {},
      fields,
      ['systems', `name:${system.name}`, 'options'],
      schemas,
      fixes,
    );
  });
};

const reconcileComponents = (
  basePath: string[],
  components: ComponentConfig[],
  schemas: ReconcileSchemas,
  fixes: ReconcileFix[],
): void => {
  components.forEach((component) => {
    const fields = schemas.components[component.name]?.fields;
    if (!fields) {
      return;
    }
    reconcileFields(
      component.config ?? {},
      fields,
      [...basePath, `name:${component.name}`, 'config'],
      schemas,
      fixes,
    );
  });
};

const reconcileAssets = (
  assets: AssetDefinition[] | undefined,
  schemas: ReconcileSchemas,
  fixes: ReconcileFix[],
): void => {
  if (assets === undefined) {
    fixes.push({ path: ['assets'], value: [] });
    return;
  }

  assets.forEach((asset) => {
    const schema = schemas.assets[asset.kind];
    if (!schema) {
      return;
    }

    if (schema.fields) {
      reconcileFields(
        asset.data ?? {},
        schema.fields,
        ['assets', `id:${asset.id}`, 'data'],
        schemas,
        fixes,
      );
    }
  });
};

export const reconcileConfig = (
  config: unknown,
  schemas: ReconcileSchemas,
): ReconcileFix[] => {
  const game = (config ?? {}) as GameDefinition;
  const fixes: ReconcileFix[] = [];

  const components = (items: ComponentConfig[], path: string[]): void => {
    reconcileComponents(path, items, schemas, fixes);
  };

  const reconcileOverrides = (actor: ActorDefinition, path: string[]): void => {
    for (const [target, patch] of Object.entries(actor.overrides ?? {})) {
      for (const [name, values] of Object.entries(patch?.components ?? {})) {
        const fields = schemas.components[name]?.fields;
        if (!fields) {
          continue;
        }

        // Script options are complete even when the component override is partial.
        const patchPath = path.concat('overrides', target, 'components', name);
        reconcileScripts(values, fields, patchPath, schemas, fixes);
      }
    }
  };

  const visit = { actor: reconcileOverrides, components };
  for (const scene of game.scenes ?? []) {
    visitDeclarations(
      scene.actors ?? [],
      ['scenes', 'id:' + scene.id, 'actors'],
      visit,
    );
  }
  visitDeclarations(game.templates, ['templates'], visit);

  reconcileSystems(game.systems, schemas, fixes);

  reconcileGlobalOptions(game.globalOptions, schemas, fixes);

  reconcileAssets(game.assets, schemas, fixes);

  return fixes;
};
