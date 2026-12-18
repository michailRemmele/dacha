import * as Dacha from '../../../index';
import { getSchema } from '..';

import fixture from './builtin-schemas.json';
import { normalizeSchema } from './normalize-schema';

type Group = 'components' | 'systems' | 'assets';
const NAME_KEY: Record<Group, string> = {
  components: 'componentName',
  systems: 'systemName',
  assets: 'assetName',
};
const KIND: Record<Group, string> = {
  components: 'component',
  systems: 'system',
  assets: 'asset',
};

const byName = (group: Group, name: string): unknown =>
  Object.values(Dacha).find(
    (value) =>
      typeof value === 'function' &&
      (value as unknown as Record<string, unknown>)[NAME_KEY[group]] === name &&
      getSchema(value),
  );

describe.each(['components', 'systems', 'assets'] as Group[])(
  'built-in %s',
  (group) => {
    it.each(Object.keys(fixture[group]))(
      '%s matches the editor schema it replaces',
      (name) => {
        const schema = getSchema(byName(group, name));

        expect(schema).toMatchObject({ kind: KIND[group], name });
        expect(normalizeSchema(schema as never)).toEqual(
          (fixture[group] as Record<string, unknown>)[name],
        );
      },
    );
  },
);

it('PixiView has a name and no fields', () => {
  expect(Dacha.PixiView.componentName).toBe('PixiView');
  expect(getSchema(Dacha.PixiView)?.fields).toEqual([]);
});

test('built-in selectors accept absent groups and preserve collision layer IDs', () => {
  function options(component: unknown, name: string): Dacha.GetFieldOptionsFn {
    const field = getSchema(component)?.fields.find(
      (item) => item.name === name,
    );
    if (field?.type !== 'select' || typeof field.options !== 'function') {
      throw new Error('Missing selector ' + name);
    }
    return field.options;
  }
  const sorting = options(Dacha.Sprite, 'sortingLayer');
  const group = options(Dacha.AudioSource, 'group');
  const layer = options(Dacha.Collider, 'layer');
  const empty = { values: {}, globalOptions: {} };
  expect(sorting(empty)).toEqual([]);
  expect(group(empty)).toEqual(['master']);
  expect(layer(empty)).toEqual([{ title: 'default', value: 'default' }]);
  const input = {
    values: {},
    globalOptions: {
      sorting: { layers: [{ name: 'sky' }] },
      audioGroups: { groups: [{ name: 'fx' }] },
      physics: { collisionLayers: [{ name: 'Walls', id: 'w' }] },
    },
  };
  expect(sorting(input)).toEqual(['sky']);
  expect(group(input)).toEqual(['master', 'fx']);
  expect(layer(input)).toContainEqual({ title: 'Walls', value: 'w' });
  input.globalOptions.physics.collisionLayers[0].name = 'Stone';
  expect(layer(input)).toContainEqual({ title: 'Stone', value: 'w' });
});
