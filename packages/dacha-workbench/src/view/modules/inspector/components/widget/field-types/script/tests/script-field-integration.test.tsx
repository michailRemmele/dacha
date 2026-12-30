let mockSchemas: Record<string, unknown>;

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

import { DefineBehavior, DefineShader } from 'dacha';
import React, { FC, ReactElement } from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import { Field } from '../../../../field';
import { useFields } from '../../../../../hooks/use-fields';
import { EditorContext } from '../../../../../../../providers/editor-provider/editor-provider';
import type { Editor } from '../../../../../../../../editor';
import { createTestSchemas } from '../../../../../../../../editor/tests/create-test-schemas';
import {
  openFieldTarget,
  type Fields,
} from '../../../../../../../../project/fields';
import type { WidgetProps } from '../../../../../../../../types/widget-schema';
import { createTestEditor } from '../../../../../../../../editor/tests/create-test-editor';

beforeAll(async () => {
  await createInstance()
    .use(initReactI18next)
    .init({ lng: 'en', resources: {} });
});

beforeEach(() => {
  mockSchemas = { Wave: { fields: [] } };
  Object.defineProperty(window, 'electron', {
    writable: true,
    value: {
      getWorkbenchConfig: () => ({ formatWidgetNames: true }),
      createBehavior: jest.fn(),
    },
  });
});

const Script: FC<{ id?: string; language?: string }> = ({ id, language }) => {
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
    <Field
      name="list"
      type="script"
      kind="behavior"
      multiple
      fields={fields}
      context={{ language }}
    />
  );
};

describe('ScriptField through Field and the editor', () => {
  it('keeps an option edited inside an entry when the list changes', () => {
    const list = [{ id: 'b1', name: 'Patrol', options: { speed: 1 } }];
    const editor = createTestEditor({
      systems: [{ name: 'Test', options: { list } }],
    });
    mockSchemas.Patrol = {
      view: ({ fields }: WidgetProps): ReactElement => (
        <button onClick={() => fields.get('speed').set(5)}>Set speed</button>
      ),
    };

    render(
      <EditorContext.Provider value={editor}>
        <Script />
      </EditorContext.Provider>,
    );

    fireEvent.click(screen.getByText('Set speed'));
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

@DefineBehavior({ name: 'Patrol' })
class Patrol {}

@DefineShader({ name: 'Wave' })
class Wave {}

test('explicit script controls pass their kind and scope context to one branch', () => {
  const options = {
    intro: { rows: [{ id: 'a' }] },
    effect: { name: 'Wave', options: {} },
  };
  const list = [{ id: 'b1', name: 'Patrol', options }];
  const editor = createTestEditor(
    { systems: [{ name: 'Test', options: { list } }] },
    createTestSchemas({ Patrol, Wave }),
  );
  const project = editor.getSnapshot();
  const local = { language: 'local' };
  let entry: Fields;
  let effect: Fields;
  mockSchemas.Patrol = {
    fields: [{ type: 'script', name: 'effect', kind: 'shader' }],
    view: ({ fields }: WidgetProps): ReactElement => {
      entry = fields;
      return <Field {...fields.schema[0]} fields={fields} context={local} />;
    },
  };
  mockSchemas.Wave = {
    view: ({ fields }: WidgetProps): null => {
      effect = fields;
      return null;
    },
  };

  const form = (language: string): ReactElement => (
    <EditorContext.Provider value={editor}>
      <Script language={language} />
    </EditorContext.Provider>
  );
  const { rerender } = render(form('en'));
  const check = (language: string): string => {
    const target = openFieldTarget(entry, project);
    const fields = target.bind(project, jest.fn())!;
    expect(fields.context).toEqual({ language });
    const intro = fields.get('intro').object();
    expect(intro.get('rows').item('a').context).toBe(entry.context);
    expect(fields.get('effect').script({}).context).toBe(entry.context);
    expect(
      openFieldTarget(effect, project).bind(project, jest.fn())!.context,
    ).toBe(local);
    return target.key;
  };

  const key = check('en');
  rerender(form('fr'));
  expect(check('fr')).toBe(key);
  expect(editor.getSnapshot()).toBe(project);
});
