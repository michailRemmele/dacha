import type { ReactElement } from 'react';
import { act, render, screen } from '@testing-library/react';
import type { GetFieldOptionsFn } from 'dacha';
import { useFields } from '../../../../hooks/use-fields';
import { WidgetFieldProvider } from '../../widget-field-context';
import { createTestEditor } from '../../../../../../../editor/tests/create-test-editor';
import { SelectField } from '../select';
import { MultiSelectField } from '../multi-select';

jest.mock('../../../../../../hooks/use-editor', () => ({
  useEditor: (): typeof mockEditor => mockEditor,
}));
jest.mock('react-i18next', () => ({
  useTranslation: (): unknown => ({ t: String }),
}));
jest.mock('antd', () => ({
  Button: jest.requireActual('antd').Button,
  Tooltip: jest.requireActual('antd').Tooltip,
  Select: ({ options }: { options: { label: string }[] }): ReactElement => (
    <output>{options.map((option) => option.label).join(',')}</output>
  ),
}));

const mockEditor = createTestEditor({
  scenes: [
    {
      id: 's',
      name: 'Scene',
      actors: [{ id: 'a', templateId: 'base', name: 'Actor', overrides: {} }],
    },
  ],
  templates: [
    {
      id: 'base',
      name: 'Base',
      children: [],
      components: [{ name: 'Choices', config: { mode: 'inherited' } }],
    },
  ],
  globalOptions: [{ name: 'sorting', options: { layers: ['shared'] } }],
});

test('select and multiselect see effective siblings and global settings after edit, revert and undo', () => {
  const options: GetFieldOptionsFn = ({ values, globalOptions }) => {
    expect(Object.isFrozen(values)).toBe(true);
    expect(Object.isFrozen(globalOptions)).toBe(true);
    expect(Object.isFrozen(globalOptions.sorting?.layers)).toBe(true);
    return [
      values.mode as string,
      ...(globalOptions.sorting?.layers as string[]),
    ];
  };
  const Controls = (): ReactElement | null => {
    const fields = useFields(
      {
        kind: 'component',
        actor: { context: { kind: 'scene', id: 's' }, id: 'a' },
        name: 'Choices',
      },
      {},
    );
    if (!fields) {
      return null;
    }
    const field = fields.get('mode');
    return (
      <WidgetFieldProvider value={{ fields, field, name: 'mode' }}>
        <SelectField options={options} value={null} label="Select" />
        <MultiSelectField options={options} value={[]} label="Multi select" />
        <button onClick={() => field.set('local')}>Edit</button>
        <button onClick={field.revert}>Revert mode</button>
      </WidgetFieldProvider>
    );
  };
  render(<Controls />);
  expect(screen.getAllByText('inherited,shared')).toHaveLength(2);
  act(() => screen.getByText('Edit').click());
  expect(screen.getAllByText('local,shared')).toHaveLength(2);
  expect(mockEditor.getSnapshot().scenes.get('s').actors[0].overrides).toEqual({
    '': { components: { Choices: { mode: 'local' } } },
  });
  act(() => mockEditor.undo());
  expect(screen.getAllByText('inherited,shared')).toHaveLength(2);
  expect(mockEditor.getSnapshot().scenes.get('s').actors[0].overrides).toEqual(
    {},
  );

  act(() => mockEditor.redo());
  act(() =>
    mockEditor.execute((project) => {
      project
        .fields(
          {
            kind: 'component',
            actor: { context: { kind: 'template', id: 'base' }, id: 'base' },
            name: 'Choices',
          },
          [],
        )
        .set('mode', 'updated');
      project
        .fields({ kind: 'setting', name: 'sorting' }, [])
        .set('layers', ['other']);
    }),
  );
  expect(screen.getAllByText('local,other')).toHaveLength(2);

  act(() => screen.getByText('Revert mode').click());
  expect(screen.getAllByText('updated,other')).toHaveLength(2);
  act(() => mockEditor.undo());
  expect(screen.getAllByText('local,other')).toHaveLength(2);
});
