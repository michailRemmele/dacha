jest.mock('../../../../../providers', () => ({
  SchemasContext: jest.requireActual('react').createContext({}),
}));

import React, { FC } from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import type { Field as FieldSchema } from 'dacha';

import { Field } from '../../field';
import { useFields } from '../../../hooks/use-fields';
import { EditorContext } from '../../../../../providers/editor-provider/editor-provider';
import type { Editor } from '../../../../../../editor';
import { createTestEditor } from '../../../../../../editor/tests/create-test-editor';

jest.mock('../../widget/field-types', () => {
  const StubInput: FC<{
    value: unknown;
    label: string;
    onChange?: (value: unknown) => void;
    onAccept?: () => void;
    onBlur?: () => void;
  }> = ({
    value,
    label,
    onChange = (): void => void 0,
    onAccept = (): void => void 0,
    onBlur = (): void => void 0,
  }) => (
    <input
      aria-label={label}
      value={value === undefined || value === null ? '' : String(value)}
      onChange={(event): void => onChange(event.target.value)}
      onBlur={(): void => {
        onAccept();
        onBlur();
      }}
    />
  );

  return {
    fieldTypes: {
      string: StubInput,
      number: StubInput,
      script: ({ label }: { label: string }): React.ReactElement => (
        <div data-testid="script-field">{label}</div>
      ),
    },
  };
});

const buildFields = (): FieldSchema[] => [
  {
    name: 'mode',
    type: 'string',
    initialValue: 'a',
  },
  {
    name: 'extra',
    type: 'number',
    initialValue: 5,
    dependency: { name: 'mode', value: 'b' },
  },
  {
    name: 'blob',
    type: 'data',
    initialValue: [],
  },
  {
    name: 'effects',
    type: 'script',
    kind: 'filterEffect',
    multiple: true,
    dependency: { name: 'mode', value: 'b' },
  },
];

const Harness: FC<{ editor: Editor }> = ({ editor }) => (
  <EditorContext.Provider value={editor}>
    <Controls />
  </EditorContext.Provider>
);

const Controls: FC = () => {
  const schema = { fields: buildFields() };
  const fields = useFields({ kind: 'system', name: 'Collider' }, schema);
  return (
    <>
      {fields &&
        schema.fields.map((field) => (
          <Field key={field.name} {...field} fields={fields} />
        ))}
    </>
  );
};

const createEditor = (): Editor =>
  createTestEditor({ systems: [{ name: 'Collider', options: { mode: 'a' } }] });

describe('Field + DependencyField', () => {
  beforeAll(() => {
    Object.defineProperty(window, 'electron', {
      configurable: true,
      value: { getWorkbenchConfig: () => ({ formatWidgetNames: true }) },
    });
  });

  it('does not render data fields', () => {
    const editor = createEditor();
    render(<Harness editor={editor} />);

    expect(screen.queryByLabelText('Blob')).toBeNull();
    expect(screen.getAllByRole('textbox')).toHaveLength(1);
  });

  it('shows the dependent default and undoes both changes together', () => {
    const editor = createEditor();
    render(<Harness editor={editor} />);

    expect(screen.queryByLabelText('Extra')).toBeNull();

    const modeInput = screen.getByLabelText('Mode');
    fireEvent.change(modeInput, { target: { value: 'b' } });
    fireEvent.blur(modeInput);

    const extraInput = screen.getByLabelText('Extra') as HTMLInputElement;
    expect(extraInput.value).toBe('5');
    expect(editor.getSnapshot().systems.get('Collider').options.extra).toBe(5);

    act(() => editor.undo());
    expect(screen.queryByLabelText('Extra')).toBeNull();
    expect(editor.getSnapshot().systems.get('Collider').options).toEqual({
      mode: 'a',
    });
  });

  it('shows a script field only while its dependency holds', () => {
    const editor = createEditor();
    render(<Harness editor={editor} />);

    expect(screen.queryByTestId('script-field')).toBeNull();

    const modeInput = screen.getByLabelText('Mode');
    fireEvent.change(modeInput, { target: { value: 'b' } });
    fireEvent.blur(modeInput);

    expect(screen.getByTestId('script-field')).toHaveTextContent('Effects');
    expect(
      editor.getSnapshot().systems.get('Collider').options.effects,
    ).toEqual([]);

    fireEvent.change(modeInput, { target: { value: 'a' } });
    fireEvent.blur(modeInput);

    expect(screen.queryByTestId('script-field')).toBeNull();
    expect(
      editor.getSnapshot().systems.get('Collider').options.effects,
    ).toBeUndefined();
  });
});
