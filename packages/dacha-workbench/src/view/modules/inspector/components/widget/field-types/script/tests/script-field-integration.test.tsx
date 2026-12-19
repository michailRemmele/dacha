const mockSchemas: Record<string, unknown> = {};

jest.mock('../../../../../../../hooks', () => {
  return { useSchemas: (): unknown => mockSchemas };
});
jest.mock('../../../../../../../providers', () => ({
  SchemasContext: jest.requireActual('react').createContext({}),
}));
jest.mock('../..', () => ({
  fieldTypes: {
    script: jest.requireActual('..').ScriptField,
  },
}));
jest.mock('../../..', () => ({ Widget: (): null => null }));
jest.mock('../../../../section', () => ({
  Section: (props: { children: React.ReactNode }): React.ReactElement => (
    <div>{props.children}</div>
  ),
}));
jest.mock('../../../../entity-picker', () => ({
  EntitySelect: (props: {
    value: string | null;
    onAdd: (value: string | null) => void;
  }): React.ReactElement => (
    <button onClick={(): void => props.onAdd(null)}>
      {props.value ?? 'none'}
    </button>
  ),
  EntityMultiselect: (props: {
    onAdd: (value: string) => void;
  }): React.ReactElement => (
    <button onClick={(): void => props.onAdd('Wave')}>add Wave</button>
  ),
}));
jest.mock('../../../../../../../../utils/uuid', () => ({
  uuid: (): string => 'new-id',
}));

import React, { FC, ReactElement } from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import '@testing-library/jest-dom';

import { Field } from '../../../../field';
import { useFields } from '../../../../../hooks/use-fields';
import { EditorContext } from '../../../../../../../providers/editor-provider/editor-provider';
import type { Editor } from '../../../../../../../../editor';
import { createTestEditor } from '../../../../../../../../editor/tests/create-test-editor';

beforeEach(() => {
  Object.keys(mockSchemas).forEach((key) => delete mockSchemas[key]);
  Object.assign(mockSchemas, {
    Patrol: { fields: [{ name: 'speed', type: 'number', initialValue: 1 }] },
    Wave: { fields: [] },
  });
  Object.defineProperty(window, 'electron', {
    writable: true,
    value: {
      getWorkbenchConfig: () => ({ formatWidgetNames: true }),
      createBehavior: jest.fn(),
    },
  });
});

const Script: FC<{ id?: string }> = ({ id }) => {
  const fields = useFields(
    id
      ? {
          kind: 'component',
          actor: { context: { kind: 'scene', id: 's' }, id },
          name: 'Mesh',
        }
      : { kind: 'system', name: 'Test' },
    {},
  );
  if (!fields) {
    return null;
  }
  return id ? (
    <Field name="material" type="script" kind="shader" fields={fields} />
  ) : (
    <Field name="list" type="script" kind="behavior" multiple fields={fields} />
  );
};
describe('ScriptField through Field and the editor', () => {
  it('keeps an option edited inside an entry when the list changes', () => {
    const editor = createTestEditor({
      systems: [
        {
          name: 'Test',
          options: {
            list: [{ id: 'b1', name: 'Patrol', options: { speed: 1 } }],
          },
        },
      ],
    });
    render(
      <EditorContext.Provider value={editor}>
        <Script />
      </EditorContext.Provider>,
    );

    act(() => {
      editor.execute((draft) =>
        draft
          .fields({ kind: 'system', name: 'Test' }, [])
          .set('list', [{ id: 'b1', name: 'Patrol', options: { speed: 5 } }]),
      );
    });
    fireEvent.click(screen.getByText('add Wave'));

    expect(editor.getSnapshot().systems.get('Test').options.list).toEqual([
      { id: 'b1', name: 'Patrol', options: { speed: 5 } },
      { id: 'new-id', name: 'Wave', options: {} },
    ]);
  });

  it('persists an explicit clear on one instance and restores inheritance on undo', () => {
    const editor = createTestEditor({
      templates: [
        {
          id: 'base',
          name: 'Base',
          children: [],
          components: [
            {
              name: 'Mesh',
              config: { material: { name: 'Wave', options: {} } },
            },
          ],
        },
      ],
      scenes: [
        {
          id: 's',
          name: 'Scene',
          actors: ['a', 'b'].map((id) => ({
            id,
            name: id,
            templateId: 'base',
            overrides: {},
          })),
        },
      ],
    });

    const inspector = (source: Editor, actorId = 'a'): ReactElement => (
      <EditorContext.Provider value={source}>
        <Script id={actorId} />
      </EditorContext.Provider>
    );
    const { rerender } = render(inspector(editor));
    fireEvent.click(screen.getByText('Wave'));
    expect(screen.getByText('none')).toBeVisible();
    const saved = JSON.stringify(editor.getSnapshot().game);
    const overrides = (): unknown =>
      editor.getSnapshot().scenes.get('s').actors[0].overrides;
    expect(overrides()).toEqual({
      '': { components: { Mesh: { material: null } } },
    });

    act(() => editor.undo());
    expect(overrides()).toStrictEqual({});
    expect(screen.getByText('Wave')).toBeVisible();
    act(() => editor.redo());
    expect(JSON.stringify(editor.getSnapshot().game)).toBe(saved);

    const reopened = createTestEditor(JSON.parse(saved));
    rerender(inspector(reopened));
    expect(screen.getByText('none')).toBeVisible();
    rerender(inspector(reopened, 'b'));
    expect(screen.getByText('Wave')).toBeVisible();
  });
});
