import type { ReactElement } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { createInstance } from 'i18next';
import { I18nextProvider } from 'react-i18next';

import { createTestEditor } from '../../../../../../editor/tests/create-test-editor';
import { createFields } from '../../../../../../project/fields';
import { EditorContext } from '../../../../../providers/editor-provider/editor-provider';
import en from '../../../../../locales/en.json';
import { getOverrideItems } from '../override-items';
import { Field } from '../../field';
import { LabelledNumberInput } from '../../number-input';
import { SchemaForm } from '../../schema-form';

jest.mock('../../section', () => ({}));
jest.mock('../../widget/field-types', () => ({
  fieldTypes: {
    number: jest.requireActual('../../widget/field-types/number').NumberField,
  },
}));

const i18n = createInstance();

beforeAll(async () => {
  await i18n.init({
    lng: 'en',
    resources: { en: { translation: en, game: { hp: 'Health' } } },
  });
});

const setFormatting = (formatWidgetNames: boolean): void => {
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: { getWorkbenchConfig: () => ({ formatWidgetNames }) },
  });
};

beforeEach(() => setFormatting(true));

test.each([
  [true, 'Hit Points'],
  [false, 'hitPoints'],
] as const)(
  'field and Overrides follow formatWidgetNames=%s',
  (format, label) => {
    setFormatting(format);
    const values = { hitPoints: 20, 'old.key': 1 };
    const fields = createFields(
      { values, overrides: values },
      {
        kind: 'component',
        actor: { context: { kind: 'scene', id: 'scene' }, id: 'a' },
        name: 'Stats',
      },
      { fields: [{ type: 'number', name: 'hitPoints' }] },
      jest.fn(),
    );

    render(
      <I18nextProvider i18n={i18n}>
        <Field fields={fields} name="hitPoints" type="number" />
      </I18nextProvider>,
    );

    expect(screen.getByRole('spinbutton')).toHaveAccessibleName(
      new RegExp('^' + label),
    );
    expect(
      screen.getByRole('button', { name: 'Revert ' + label }),
    ).toBeVisible();
    expect(getOverrideItems(fields, i18n.t)?.[0]).toMatchObject({
      children: [
        { key: 'field:hitPoints', label: { props: { children: label } } },
        { key: 'field:old.key', label: { props: { children: 'old.key' } } },
      ],
    });
  },
);

test('a local value equal to its base stays marked until Revert reads the current base', () => {
  const editor = createTestEditor({
    templates: [
      {
        id: 'base',
        name: 'Base',
        children: [],
        components: [{ name: 'Stats', config: { points: 10 } }],
      },
    ],
    scenes: [
      {
        id: 'scene',
        name: 'Scene',
        actors: [
          {
            id: 'a',
            name: 'A',
            templateId: 'base',
            overrides: { '': { components: { Stats: { points: 10 } } } },
          },
          { id: 'b', name: 'B', templateId: 'base', overrides: {} },
        ],
      },
    ],
  });
  const context = { kind: 'scene', id: 'scene' } as const;
  const base = {
    context: { kind: 'template', id: 'base' },
    id: 'base',
  } as const;
  const fields = [
    {
      type: 'number' as const,
      name: 'points',
      description: 'hp',
      initialValue: 0,
    },
  ];

  render(
    <EditorContext.Provider value={editor}>
      <I18nextProvider i18n={i18n}>
        {['a', 'b'].map((id) => (
          <SchemaForm
            key={id}
            owner={{ kind: 'component', actor: { context, id }, name: 'Stats' }}
            schema={{ fields }}
            namespace="game"
          />
        ))}
      </I18nextProvider>
    </EditorContext.Provider>,
  );

  const [local, sibling] = screen.getAllByRole('spinbutton');
  const revert = screen.getByRole('button', { name: 'Revert Points' });
  expect(local).toHaveAccessibleDescription('hp');
  expect(local).toHaveValue(10);
  expect(sibling).toHaveValue(10);

  act(() => {
    editor.execute((project) => {
      project
        .fields({ kind: 'component', actor: base, name: 'Stats' }, fields)
        .set('points', 20);
    });
  });
  expect(local).toHaveValue(10);
  expect(sibling).toHaveValue(20);

  fireEvent.click(revert);
  expect(local).toHaveValue(20);
  expect(sibling).toHaveValue(20);
  expect(revert).not.toBeInTheDocument();
});

test('only standard rows offer inline Revert alongside a custom control', () => {
  const values = { offset: { x: 10, y: 20 }, rotation: 30 };
  const fields = createFields(
    { values, overrides: values },
    {
      kind: 'component',
      actor: { context: { kind: 'scene', id: 'scene' }, id: 'a' },
      name: 'Transform',
    },
    {},
    jest.fn(),
  );

  const Offset = ({ value }: { value: typeof values.offset }): ReactElement => (
    <>
      <LabelledNumberInput label="X" value={value.x} />
      <LabelledNumberInput label="Y" value={value.y} />
    </>
  );

  render(
    <I18nextProvider i18n={i18n}>
      <Field fields={fields} name="offset" label="Offset" component={Offset} />
      <span id="units">Degrees</span>
      <Field
        fields={fields}
        aria-describedby="units"
        name="rotation"
        label="Angle"
        type="number"
        description="Turn: {{degrees}}"
      />
    </I18nextProvider>,
  );

  expect(
    screen.getByRole('spinbutton', { name: /^Angle/ }),
  ).toHaveAccessibleDescription('Degrees Turn: {{degrees}}');
  expect(screen.getByRole('spinbutton', { name: /^X/ })).toHaveValue(10);
  expect(screen.getByRole('spinbutton', { name: /^Y/ })).toHaveValue(20);
  expect(screen.getByRole('button', { name: /^Revert / })).toHaveAccessibleName(
    'Revert Angle',
  );
});
