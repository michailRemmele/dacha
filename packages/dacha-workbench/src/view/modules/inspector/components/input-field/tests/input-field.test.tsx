jest.mock('../../../../../providers', () => ({
  ...jest.requireActual('../../../../../providers/command-provider'),
  SchemasContext: jest.requireActual('react').createContext({}),
}));

import React, { FC } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';

import { InputField } from '..';
import { NumberInput } from '../../number-input';
import { fieldValueValidators } from '../../widget/field-value-validators';
import { useFields } from '../../../hooks/use-fields';
import { CommandContext } from '../../../../../providers';
import type { CommanderStore } from '../../../../../../store';
import { createTestStore } from '../../../../../../store/tests/create-test-store';

const isFiniteNumber = (value: unknown): boolean =>
  typeof value === 'number' && Number.isFinite(value);

const Harness: FC<{
  store: CommanderStore;
  validate?: (value: unknown) => boolean;
}> = ({ store, validate }) => (
  <CommandContext.Provider value={{ store }}>
    <Controls validate={validate} />
  </CommandContext.Provider>
);

const Controls: FC<{ validate?: (value: unknown) => boolean }> = ({
  validate,
}) => {
  const fields = useFields({ kind: 'system', name: 'Collider' }, {});
  return fields ? (
    <InputField
      field={fields.get('radius')}
      component={NumberInput}
      validate={validate}
    />
  ) : null;
};
const createStore = (): CommanderStore =>
  createTestStore({ systems: [{ name: 'Collider', options: { radius: 5 } }] });

describe('InputField', () => {
  it('reverts to the committed value when input is cleared and blurred', () => {
    const store = createStore();
    const dispatchSpy = jest.spyOn(store.editor, 'execute');

    render(<Harness store={store} validate={isFiniteNumber} />);

    const input = screen.getByRole('spinbutton') as HTMLInputElement;
    expect(input.value).toBe('5');

    fireEvent.change(input, { target: { value: '' } });
    fireEvent.blur(input);

    expect(input.value).toBe('5');
    expect(store.get(['systems', 'name:Collider', 'options', 'radius'])).toBe(
      5,
    );
    expect(dispatchSpy).not.toHaveBeenCalled();

    store.editor.undo();
    expect(store.get(['systems', 'name:Collider', 'options', 'radius'])).toBe(
      5,
    );
  });

  it('commits normally for a valid new value', () => {
    const store = createStore();

    render(<Harness store={store} validate={isFiniteNumber} />);

    const input = screen.getByRole('spinbutton') as HTMLInputElement;

    fireEvent.change(input, { target: { value: '7' } });
    fireEvent.blur(input);

    expect(input.value).toBe('7');
    expect(store.get(['systems', 'name:Collider', 'options', 'radius'])).toBe(
      7,
    );
  });

  it('commits null when no validator is wired, which is why call sites must pass one', () => {
    const store = createStore();

    render(<Harness store={store} />);

    const input = screen.getByRole('spinbutton') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.blur(input);

    expect(
      store.get(['systems', 'name:Collider', 'options', 'radius']),
    ).toBeNull();
  });

  it('reverts instead of committing null when wired with the shared fieldValueValidators', () => {
    const store = createStore();

    render(<Harness store={store} validate={fieldValueValidators.number} />);

    const input = screen.getByRole('spinbutton') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.blur(input);

    expect(store.get(['systems', 'name:Collider', 'options', 'radius'])).toBe(
      5,
    );
  });
});
