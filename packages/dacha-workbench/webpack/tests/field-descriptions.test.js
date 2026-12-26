/** @jest-environment node */
const ts = require('typescript');
const { runInNewContext } = require('node:vm');
const createFieldTransformer = require('../field-descriptions');

const collectOptions = (source) => {
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
      removeComments: true,
    },
    transformers: { before: [createFieldTransformer()] },
  });

  const fields = [];
  const DefineField = (options) => {
    fields.push(options);
    return () => {};
  };
  runInNewContext(outputText, {
    exports: {},
    require: () => ({ DefineField }),
  });
  return fields;
};

test('reads the first paragraph on the decorated member or the other accessor', () => {
  expect(
    collectOptions(`
    import { DefineField as Field } from 'dacha';
    import * as engine from 'dacha';

    class Body {
      /**
       * Multiplies \`gravity\` for this {@link Body | body}.
       * See [units](https://example.org).
       *
       * Other details.
       * @remarks Not for the inspector.
       */
      @Field({ name: 'gravityScale' })
      scale = 1;

      @engine.DefineField()
      get mass() { return 1; }

      /** Affects acceleration. */
      set mass(value: number) {}
    }
  `),
  ).toEqual([
    {
      name: 'gravityScale',
      description: 'Multiplies gravity for this body. See units.',
    },
    { description: 'Affects acceleration.' },
  ]);
});

test('preserves explicit and dynamic options and ignores unrelated decorators', () => {
  expect(
    collectOptions(`
    import { DefineField } from 'dacha';
    import { DefineField as Other } from 'another-engine';

    const options = { description: 'Custom' };
    class Example {
      /** Hidden */
      @DefineField({ description: '' })
      a = 1;

      /** Replaced */
      @DefineField({ ...options })
      b = 2;

      /** Unrelated */
      @Other({})
      c = 3;

      @DefineField()
      d = 4;
    }
  `),
  ).toEqual([{ description: '' }, { description: 'Custom' }, {}, undefined]);
});
