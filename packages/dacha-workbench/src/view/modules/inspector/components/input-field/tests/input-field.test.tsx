jest.mock('../../../../../providers', () => ({
  SchemasContext: jest.requireActual('react').createContext({}),
}));

import type { FC } from 'react';
import { act, render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';

import { InputField } from '..';
import { NumberInput } from '../../number-input';
import { fieldValueValidators } from '../../widget/field-value-validators';
import { useFields } from '../../../hooks/use-fields';
import { EditorContext } from '../../../../../providers/editor-provider/editor-provider';
import type { Editor } from '../../../../../../editor';
import { createTestEditor } from '../../../../../../editor/tests/create-test-editor';

const Harness: FC<{
  editor: Editor;
  validate?: (value: unknown) => boolean;
}> = ({ editor, validate }) => (
  <EditorContext.Provider value={editor}>
    <Controls validate={validate} />
  </EditorContext.Provider>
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

const createEditor = (): Editor =>
  createTestEditor({ systems: [{ name: 'Collider', options: { radius: 5 } }] });

describe('InputField', () => {
  it('reverts to the committed value when input is cleared and blurred', () => {
    const editor = createEditor();
    const before = editor.getSnapshot();

    render(<Harness editor={editor} validate={fieldValueValidators.number} />);

    const input = screen.getByRole('spinbutton') as HTMLInputElement;
    expect(input.value).toBe('5');

    fireEvent.change(input, { target: { value: '' } });
    fireEvent.blur(input);

    expect(input.value).toBe('5');
    expect(editor.getSnapshot()).toBe(before);
  });

  it('keeps the draft on rerender and commits once on Enter followed by blur', () => {
    const editor = createEditor();

    const { rerender } = render(
      <Harness editor={editor} validate={fieldValueValidators.number} />,
    );

    const input = screen.getByRole('spinbutton') as HTMLInputElement;

    const execute = jest.spyOn(editor, 'execute');
    fireEvent.change(input, { target: { value: '7' } });
    rerender(
      <Harness editor={editor} validate={fieldValueValidators.number} />,
    );
    expect(input.value).toBe('7');
    fireEvent.keyDown(input, { key: 'Enter', keyCode: 13 });
    expect(editor.getSnapshot().systems.get('Collider').options.radius).toBe(7);
    fireEvent.blur(input);

    act(() => editor.undo());
    expect(input.value).toBe('5');
    fireEvent.blur(input);
    expect(execute).toHaveBeenCalledTimes(1);
  });

  it('accepts an explicit null for a nullable field', () => {
    const editor = createEditor();

    render(<Harness editor={editor} />);

    const input = screen.getByRole('spinbutton') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.blur(input);

    expect(
      editor.getSnapshot().systems.get('Collider').options.radius,
    ).toBeNull();
  });
});
