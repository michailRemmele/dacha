jest.mock('../../../../../../../hooks', () =>
  jest.requireActual('../../../../../../../hooks/use-project'),
);

import type { FC, ReactNode } from 'react';
import type { GameDefinition } from 'dacha';
import { act, renderHook } from '@testing-library/react';

import {
  useAssetOptions,
  useSceneOptions,
  useTemplateOptions,
  useActorOptions,
} from '../use-reference-options';
import { EditorContext } from '../../../../../../../providers/editor-provider/editor-provider';
import type { Editor } from '../../../../../../../../editor';
import { createTestEditor } from '../../../../../../../../editor/tests/create-test-editor';

const data = (): Partial<GameDefinition> => ({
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
});

const wrapper = (editor: Editor): FC<{ children: ReactNode }> =>
  function Wrapper({ children }) {
    return (
      <EditorContext.Provider value={editor}>{children}</EditorContext.Provider>
    );
  };

const run = <T,>(hook: () => T): T =>
  renderHook(hook, { wrapper: wrapper(createTestEditor(data())) }).result
    .current;

describe('reference options', () => {
  it('lists scenes by ID', () => {
    expect(run(() => useSceneOptions()).options).toEqual([
      { title: 'Level 1', value: 's1' },
      { title: 'Menu', value: 's2' },
    ]);
  });

  it('renaming a template updates its label and keeps the selected ID', () => {
    const editor = createTestEditor(data());
    const { result } = renderHook(useTemplateOptions, {
      wrapper: wrapper(editor),
    });
    act(() =>
      editor.execute((project) =>
        project.actors({ kind: 'template', id: 'hive' }).rename('hive', 'Nest'),
      ),
    );
    expect(result.current.options[0]).toEqual({ title: 'Nest', value: 'hive' });
    act(() => editor.undo());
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

  it('offers the current template and its children only in a template', () => {
    expect(
      run(() => useActorOptions({ kind: 'template', id: 'hive' })),
    ).toEqual({
      available: true,
      options: [
        { title: 'Hive', value: 'hive' },
        { title: 'Hive / Core', value: 'hive/hive-core' },
      ],
    });
  });

  it('lists assets of the matching kind only', () => {
    expect(run(() => useAssetOptions('texture')).options).toEqual([
      { title: 'Hero', value: 'tex' },
    ]);
  });
});
