jest.mock('../../../../../providers', () => ({
  ...jest.requireActual('../../../../../providers/command-provider'),
  SchemasContext: jest.requireActual('react').createContext({}),
}));

import React, { FC } from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import type { Field as FieldSchema } from 'dacha';

import { Field } from '../../field';
import { useFields } from '../../../hooks/use-fields';
import { CommandContext } from '../../../../../providers';
import type { CommanderStore } from '../../../../../../store';
import { createTestStore } from '../../../../../../store/tests/create-test-store';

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
    title: 'Mode',
    initialValue: 'a',
  },
  {
    name: 'extra',
    type: 'number',
    title: 'Extra',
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
    title: 'Effects',
    kind: 'filterEffect',
    multiple: true,
    dependency: { name: 'mode', value: 'b' },
  },
];

const Harness: FC<{ store: CommanderStore }> = ({ store }) => (
  <CommandContext.Provider value={{ store }}>
    <Controls />
  </CommandContext.Provider>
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
const createStore = (): CommanderStore =>
  createTestStore({ systems: [{ name: 'Collider', options: { mode: 'a' } }] });

describe('Field + DependencyField', () => {
  it('does not render data fields', () => {
    const store = createStore();
    render(<Harness store={store} />);

    expect(screen.queryByLabelText('Blob')).toBeNull();
    expect(screen.getAllByRole('textbox')).toHaveLength(1);
  });

  it('fills initialValue when a dependency field becomes visible', () => {
    const store = createStore();
    render(<Harness store={store} />);

    expect(screen.queryByLabelText('Extra')).toBeNull();

    const modeInput = screen.getByLabelText('Mode');
    fireEvent.change(modeInput, { target: { value: 'b' } });
    fireEvent.blur(modeInput);

    const extraInput = screen.getByLabelText('Extra') as HTMLInputElement;
    expect(extraInput.value).toBe('5');
    expect(store.get(['systems', 'name:Collider', 'options', 'extra'])).toBe(5);
  });

  it('shows a script field only while its dependency holds', () => {
    const store = createStore();
    render(<Harness store={store} />);

    expect(screen.queryByTestId('script-field')).toBeNull();

    const modeInput = screen.getByLabelText('Mode');
    fireEvent.change(modeInput, { target: { value: 'b' } });
    fireEvent.blur(modeInput);

    expect(screen.getByTestId('script-field')).toHaveTextContent('Effects');
    expect(
      store.get(['systems', 'name:Collider', 'options', 'effects']),
    ).toEqual([]);

    fireEvent.change(modeInput, { target: { value: 'a' } });
    fireEvent.blur(modeInput);

    expect(screen.queryByTestId('script-field')).toBeNull();
    expect(
      store.get(['systems', 'name:Collider', 'options', 'effects']),
    ).toBeUndefined();
  });

  it('groups the fill with the triggering change for undo', () => {
    const store = createStore();
    render(<Harness store={store} />);

    const modeInput = screen.getByLabelText('Mode');
    fireEvent.change(modeInput, { target: { value: 'b' } });
    fireEvent.blur(modeInput);

    expect(store.get(['systems', 'name:Collider', 'options', 'mode'])).toBe(
      'b',
    );
    expect(store.get(['systems', 'name:Collider', 'options', 'extra'])).toBe(5);

    act(() => {
      store.editor.undo();
    });

    expect(store.get(['systems', 'name:Collider', 'options', 'mode'])).toBe(
      'a',
    );
    expect(
      store.get(['systems', 'name:Collider', 'options', 'extra']),
    ).toBeUndefined();
  });
});
