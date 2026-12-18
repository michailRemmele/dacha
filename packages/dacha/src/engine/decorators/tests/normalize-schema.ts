import type { GetFieldOptionsFn } from '..';

type AnyRecord = Record<string, unknown>;

const LAYERS = [
  { id: 'layer-1', name: 'first' },
  { id: 'layer-2', name: 'second' },
];

const globalOptions = {
  sorting: { layers: LAYERS },
  audioGroups: { groups: LAYERS },
  physics: { collisionLayers: LAYERS },
};

export interface NormalizedSchema {
  title?: string;
  icon?: string;
  sections?: AnyRecord;
  fields: AnyRecord[];
}

export const normalizeSchema = (schema: {
  title?: string;
  icon?: string;
  sections?: AnyRecord;
  fields?: AnyRecord[];
}): NormalizedSchema =>
  JSON.parse(
    JSON.stringify({
      title: schema.title,
      icon: schema.icon,
      sections: schema.sections,
      fields: (schema.fields ?? []).map((field) => ({
        ...field,
        options:
          typeof field.options === 'function'
            ? (field.options as GetFieldOptionsFn)({
                values: {},
                globalOptions,
              })
            : field.options,
      })),
    }),
  ) as NormalizedSchema;
