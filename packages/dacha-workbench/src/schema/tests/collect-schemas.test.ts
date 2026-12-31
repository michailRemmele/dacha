const SCHEMA = Symbol('schema');
jest.mock('dacha', () => ({
  getSchema: (value: unknown): unknown =>
    typeof value === 'function'
      ? (value as unknown as Record<symbol, unknown>)[SCHEMA]
      : undefined,
}));

const mockBuiltins: unknown[] = [];
const mockBuiltinViews: Record<string, Record<string, unknown>> = {};
jest.mock('../builtins', () => ({
  BUILTIN_CANDIDATES: mockBuiltins,
  builtinViews: mockBuiltinViews,
}));

import { defineWidget } from '../../hocs';
import { widgetRegistry } from '../../hocs/widget-registry';
import { collectSchemas } from '../collect-schemas';
import {
  NAMESPACE_EDITOR,
  NAMESPACE_EXTENSION,
} from '../../view/providers/schemas-provider/consts';

const cls = (schema: object): unknown =>
  Object.assign(function Cls(): void {}, { [SCHEMA]: schema });

const Sprite = cls({
  kind: 'component',
  name: 'Sprite',
  icon: 'Picture',
  fields: [],
});
const Renderer = cls({ kind: 'system', name: 'Renderer', fields: [] });
const Move = cls({
  kind: 'component',
  name: 'Move',
  fields: [{ name: 'speed', type: 'number' }],
});
const Wave = cls({ kind: 'shader', name: 'Wave', fields: [] });
const Patrol = cls({ kind: 'behavior', name: 'Patrol', fields: [] });
const Blur = cls({ kind: 'filterEffect', name: 'Blur', fields: [] });
const Tex = cls({ kind: 'asset', name: 'tex', fields: [] });

const View = (): null => null;
const ProjectView = (): null => null;

const setBuiltins = (...values: unknown[]): void => {
  mockBuiltins.splice(0, mockBuiltins.length, ...values);
};

beforeEach(() => {
  setBuiltins();
  Object.keys(mockBuiltinViews).forEach((key) => delete mockBuiltinViews[key]);
  widgetRegistry.clear();
});

describe('collectSchemas', () => {
  it('puts built-ins in the editor namespace and project classes in the extension one', () => {
    setBuiltins(Sprite, Renderer);
    const result = collectSchemas([{ default: Move }]);

    expect(result.components).toEqual([
      {
        name: 'Move',
        namespace: NAMESPACE_EXTENSION,
        schema: { fields: [{ name: 'speed', type: 'number' }] },
        class: Move,
      },
      {
        name: 'Sprite',
        namespace: NAMESPACE_EDITOR,
        schema: { icon: 'Picture', fields: [] },
        class: Sprite,
      },
    ]);
    expect(result.systems.map((e) => e.name)).toEqual(['Renderer']);
  });

  it('reads default and named exports, once per class', () => {
    const result = collectSchemas([{ default: Move, Move }, { Move }, { Tex }]);

    expect(result.components.map((e) => e.name)).toEqual(['Move']);
    expect(result.assets.map((e) => e.name)).toEqual(['tex']);
  });

  it('puts every kind in its own group and keeps the class on the entry', () => {
    const result = collectSchemas([
      { default: Wave },
      { default: Patrol },
      { default: Blur },
    ]);

    expect(result.shaders.map((e) => e.name)).toEqual(['Wave']);
    expect(result.shaders[0].class).toBe(Wave);
    expect(result.behaviors.map((e) => e.name)).toEqual(['Patrol']);
    expect(result.filterEffects.map((e) => e.name)).toEqual(['Blur']);
    expect(Object.keys(result).sort()).toEqual([
      'assets',
      'behaviors',
      'components',
      'filterEffects',
      'shaders',
      'systems',
    ]);
  });

  it('sorts every group by name, mixing built-ins and project classes', () => {
    const Zoom = cls({ kind: 'component', name: 'Zoom', fields: [] });
    const Audio = cls({ kind: 'asset', name: 'audio', fields: [] });
    const Ash = cls({ kind: 'shader', name: 'Ash', fields: [] });

    setBuiltins(Zoom, Sprite, Tex, Wave);
    const result = collectSchemas([{ Move, Audio, Ash }]);

    expect(result.components.map((e) => e.name)).toEqual([
      'Move',
      'Sprite',
      'Zoom',
    ]);
    expect(result.assets.map((e) => e.name)).toEqual(['audio', 'tex']);
    expect(result.shaders.map((e) => e.name)).toEqual(['Ash', 'Wave']);
  });

  it('resolves views by name, from the registry for project classes', () => {
    setBuiltins(Renderer);
    mockBuiltinViews.system = { Renderer: View };
    defineWidget('Move')(ProjectView);

    const result = collectSchemas([{ Move }]);

    expect(result.systems[0].schema.view).toBe(View);
    expect(result.components[0].schema.view).toBe(ProjectView);
  });

  it('prefers the Animation view and falls back to the game widget for the same asset class', () => {
    const Animation = cls({ kind: 'asset', name: 'animation', fields: [] });
    setBuiltins(Animation);
    mockBuiltinViews.asset = { animation: View };
    defineWidget('animation')(ProjectView);

    expect(collectSchemas([]).assets[0].schema.view).toBe(View);
    delete mockBuiltinViews.asset.animation;
    expect(collectSchemas([]).assets[0]).toMatchObject({
      class: Animation,
      namespace: NAMESPACE_EDITOR,
      schema: { view: ProjectView },
    });
  });

  it('gives a built-in view only to schemas of its kind', () => {
    const AudioComponent = cls({ kind: 'component', name: 'tex', fields: [] });
    setBuiltins(Tex);
    mockBuiltinViews.asset = { tex: View };

    const result = collectSchemas([{ AudioComponent }]);

    expect(result.assets[0].schema.view).toBe(View);
    expect(result.components[0].schema.view).toBeUndefined();
  });

  it('ignores exports without a schema', () => {
    const modules = [
      undefined,
      null,
      1,
      'x',
      { a: 1, b: null, c: (): number => 1, d: class {}, e: { [SCHEMA]: {} } },
    ];

    expect(() => collectSchemas(modules)).not.toThrow();
    expect(collectSchemas(modules).components).toEqual([]);
  });

  it('returns fresh objects on every call', () => {
    const first = collectSchemas([{ default: Move }]);
    const second = collectSchemas([]);

    expect(first.components).toHaveLength(1);
    expect(second.components).toHaveLength(0);
  });
});
