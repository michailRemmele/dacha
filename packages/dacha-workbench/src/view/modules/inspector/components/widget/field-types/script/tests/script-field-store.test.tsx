const mockSchemas: Record<string, unknown> = {};

jest.mock('../../../../../../../hooks', () => {
  const { useConfig } = jest.requireActual(
    '../../../../../../../hooks/use-config',
  );
  const { useCommander } = jest.requireActual(
    '../../../../../../../hooks/use-commander',
  );
  return { useConfig, useCommander, useSchemas: (): unknown => mockSchemas };
});
jest.mock('../../../../../../../providers', () => ({
  ...jest.requireActual('../../../../../../../providers/command-provider'),
  SchemasContext: jest.requireActual('react').createContext({}),
}));
jest.mock('../..', () => ({
  fieldTypes: {
    script: jest.requireActual('..').ScriptField,
  },
}));
jest.mock('../../..', () => ({ Widget: (): null => null }));
jest.mock('../../../../custom-widget', () => ({
  CustomWidget: (): null => null,
}));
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
import { InspectorConfigProvider } from '../../../../../../../providers/inspector-config-provider';
import { CommandContext } from '../../../../../../../providers';
import type { CommanderStore, Data } from '../../../../../../../../store';
import { createTestStore } from '../../../../../../../../store/tests/create-test-store';
import { ROOT_SCOPE } from '../../../../../../../../consts/scopes';

const Harness: FC<{ store: CommanderStore; children: ReactElement }> = ({
  store,
  children,
}) => {
  const context = React.useMemo(
    () => ({
      store,
    }),
    [store],
  );
  return (
    <CommandContext.Provider value={context}>
      {children}
    </CommandContext.Provider>
  );
};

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

describe('ScriptField through Field and the store', () => {
  it('keeps an option edited inside an entry when the list changes', () => {
    const store = createTestStore({
      actor: { list: [{ id: 'b1', name: 'Patrol', options: { speed: 1 } }] },
    } as Data);
    render(
      <Harness store={store}>
        <Field
          name="list"
          type="script"
          kind="behavior"
          multiple
          path={['actor']}
        />
      </Harness>,
    );

    act(() => {
      store.editor.reconcile([
        { path: ['actor', 'list', 'id:b1', 'options', 'speed'], value: 5 },
      ]);
    });
    fireEvent.click(screen.getByText('add Wave'));

    expect(store.get(['actor', 'list'])).toEqual([
      { id: 'b1', name: 'Patrol', options: { speed: 5 } },
      { id: 'new-id', name: 'Wave', options: {} },
    ]);
  });

  it('persists an explicit clear on one instance and restores inheritance on undo', () => {
    const store = createTestStore({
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
          actors: ['a', 'b'].map((id) => ({
            id,
            name: id,
            templateId: 'base',
            overrides: {},
          })),
        },
      ],
    });
    const path = ['scenes', 'id:s', 'actors', 'id:a'];
    const inspector = (
      source: CommanderStore,
      actorPath = path,
    ): ReactElement => (
      <Harness store={source}>
        <InspectorConfigProvider
          actor={{
            context: { kind: 'scene', id: 's' },
            id: actorPath[3].slice(3),
          }}
          path={actorPath}
        >
          <Field
            name="material"
            type="script"
            kind="shader"
            path={actorPath.concat('components', 'name:Mesh', 'config')}
          />
        </InspectorConfigProvider>
      </Harness>
    );
    const { rerender } = render(inspector(store));
    fireEvent.click(screen.getByText('Wave'));
    expect(screen.getByText('none')).toBeVisible();
    const saved = JSON.stringify(store.get([]));
    const overrides = path.concat('overrides');
    expect(store.get(overrides)).toEqual({
      '': { components: { Mesh: { material: null } } },
    });

    act(() => store.undo({ scope: ROOT_SCOPE }));
    expect(store.get(overrides)).toStrictEqual({});
    expect(screen.getByText('Wave')).toBeVisible();
    act(() => store.redo({ scope: ROOT_SCOPE }));
    expect(JSON.stringify(store.get([]))).toBe(saved);

    const reopened = createTestStore(JSON.parse(saved) as Data);
    rerender(inspector(reopened));
    expect(screen.getByText('none')).toBeVisible();
    rerender(inspector(reopened, ['scenes', 'id:s', 'actors', 'id:b']));
    expect(screen.getByText('Wave')).toBeVisible();
  });
});
