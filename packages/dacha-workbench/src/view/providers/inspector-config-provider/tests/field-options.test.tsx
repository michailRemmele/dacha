import type { ReactElement } from 'react';
import { act, render, screen } from '@testing-library/react';
import type { GetFieldOptionsFn } from 'dacha';
import { InspectorConfigProvider } from '..';

import type { CommanderStore } from '../../../../store';
import { createTestStore } from '../../../../store/tests/create-test-store';
import { useCommander } from '../../../hooks/use-commander';
import { setValue } from '../../../commands/base/set';
import { SelectField } from '../../../modules/inspector/components/widget/field-types/select';
import { MultiSelectField } from '../../../modules/inspector/components/widget/field-types/multi-select';

jest.mock('../../../hooks/use-store', () => ({
  useStore: (): CommanderStore => mockStore,
}));
jest.mock('../../index', () => ({
  CommandScopeContext: jest
    .requireActual<typeof import('react')>('react')
    .createContext('root'),
  SchemasContext: jest
    .requireActual<typeof import('react')>('react')
    .createContext({}),
}));
jest.mock('react-i18next', () => ({
  useTranslation: (): unknown => ({ t: String }),
}));
jest.mock('antd', () => ({
  Select: ({ options }: { options: { label: string }[] }): ReactElement => (
    <output>{options.map((option) => option.label).join(',')}</output>
  ),
}));

const mockStore = createTestStore({
  scenes: [
    {
      id: 's',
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
const path = ['scenes', 'id:s', 'actors', 'id:a'];
const mode = [...path, 'components', 'name:Choices', 'config', 'mode'];

test('both dynamic options callbacks see inherited siblings, live edits, undo and project data', () => {
  const options: GetFieldOptionsFn = (get) => [
    get(mode) as string,
    ...(get([
      'globalOptions',
      'name:sorting',
      'options',
      'layers',
    ]) as string[]),
  ];
  const Controls = (): ReactElement => {
    const { dispatch } = useCommander();
    return (
      <>
        <SelectField options={options} value={null} label="Select" />
        <MultiSelectField options={options} value={[]} label="Multi select" />
        <button
          onClick={() =>
            dispatch((send, get) => {
              send(setValue(mode, 'local'));
              expect(get(mode)).toBe('local');
            })
          }
        >
          Edit
        </button>
      </>
    );
  };
  render(
    <InspectorConfigProvider
      actor={{ context: { kind: 'scene', id: 's' }, id: 'a' }}
      path={path}
    >
      <Controls />
    </InspectorConfigProvider>,
  );
  expect(screen.getAllByText('inherited,shared')).toHaveLength(2);
  act(() => screen.getByRole('button').click());
  expect(screen.getAllByText('local,shared')).toHaveLength(2);
  expect(mockStore.get([...path, 'overrides'])).toEqual({
    '': { components: { Choices: { mode: 'local' } } },
  });
  act(() => mockStore.undo({ scope: 'root' }));
  expect(screen.getAllByText('inherited,shared')).toHaveLength(2);
  expect(mockStore.get([...path, 'overrides'])).toEqual({});
});
