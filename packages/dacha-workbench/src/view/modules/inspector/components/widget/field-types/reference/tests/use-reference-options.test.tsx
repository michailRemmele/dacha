jest.mock('../../../../../../../hooks', () =>
  jest.requireActual('../../../../../../../hooks/use-project'),
);
jest.mock('../../../../../../../providers', () =>
  jest.requireActual('../../../../../../../providers/command-provider'),
);

import React, { FC, ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react';

import {
  useAssetOptions,
  useSceneOptions,
  useTemplateOptions,
  useActorOptions,
} from '../use-reference-options';
import { CommandContext } from '../../../../../../../providers';
import type { CommanderStore, Data } from '../../../../../../../../store';
import { createTestStore } from '../../../../../../../../store/tests/create-test-store';

const data = (): Data =>
  ({
    scenes: [
      {
        id: 's1',
        name: 'Level 1',
        actors: [
          {
            id: 'turret',
            name: 'Turret Block',
            components: [],
            children: [
              { id: 'tower', name: 'Tower', components: [], children: [] },
            ],
          },
        ],
      },
      { id: 's2', name: 'Menu', actors: [] },
    ],
    templates: [
      {
        id: 'hive',
        name: 'Hive',
        components: [],
        children: [
          { id: 'hive-core', name: 'Core', components: [], children: [] },
        ],
      },
      { id: 'creature', name: 'Creature', components: [], children: [] },
    ],
    assets: [
      { id: 'tex', name: 'Hero', kind: 'texture', data: {} },
      { id: 'snd', name: 'Jump', kind: 'audio', data: {} },
    ],
  }) as unknown as Data;

const wrapper = (store: CommanderStore): FC<{ children: ReactNode }> =>
  function Wrapper({ children }) {
    const context = React.useMemo(
      () => ({
        store,
      }),
      [],
    );
    return (
      <CommandContext.Provider value={context}>
        {children}
      </CommandContext.Provider>
    );
  };

const run = <T,>(hook: () => T): T =>
  renderHook(hook, { wrapper: wrapper(createTestStore(data())) }).result
    .current;

describe('reference options', () => {
  it('lists scenes by ID', () => {
    expect(run(() => useSceneOptions()).options).toEqual([
      { title: 'Level 1', value: 's1' },
      { title: 'Menu', value: 's2' },
    ]);
  });

  it('renaming a template updates its label and keeps the selected ID', () => {
    const store = createTestStore(data());
    const { result } = renderHook(useTemplateOptions, {
      wrapper: wrapper(store),
    });
    act(() =>
      store.editor.execute((project) =>
        project.actors({ kind: 'template', id: 'hive' }).rename('hive', 'Nest'),
      ),
    );
    expect(result.current.options[0]).toEqual({ title: 'Nest', value: 'hive' });
    act(() => store.editor.undo());
    expect(result.current.options[0]).toEqual({ title: 'Hive', value: 'hive' });
  });

  it('lists root templates only', () => {
    expect(run(() => useTemplateOptions()).options).toEqual([
      { title: 'Hive', value: 'hive' },
      { title: 'Creature', value: 'creature' },
    ]);
  });

  it('lists the actors of the scene being edited with their parent path', () => {
    expect(run(() => useActorOptions({ kind: 'scene', id: 's1' }))).toEqual({
      available: true,
      options: [
        { title: 'Turret Block', value: 'turret' },
        { title: 'Turret Block / Tower', value: 'tower' },
      ],
    });
  });

  it('offers no actors outside a scene', () => {
    expect(
      run(() => useActorOptions({ kind: 'template', id: 'hive' })),
    ).toEqual({
      available: false,
      options: [],
    });
  });

  it('lists assets of the matching kind only', () => {
    expect(run(() => useAssetOptions('texture')).options).toEqual([
      { title: 'Hero', value: 'tex' },
    ]);
  });
});
