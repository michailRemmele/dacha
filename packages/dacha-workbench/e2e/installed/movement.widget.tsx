import React from 'react';
import {
  defineWidget,
  Field,
  useExtension,
  type WidgetProps,
  type WidgetSchema,
} from 'dacha-workbench';

type CheckIcon<Name extends WidgetSchema['icon']> = Name;

export type KnownIcon = CheckIcon<'Heart'>;
// @ts-expect-error The package must preserve the set of supported icons.
export type UnknownIcon = CheckIcon<'MissingWorkbenchIcon'>;

const MovementWidget = ({ fields }: WidgetProps): React.ReactElement => {
  const id = React.useId();
  const { modules } = useExtension();
  const speed = fields.get('speed').value;

  return (
    <div data-testid="movement-widget" data-modules={modules.length}>
      <Field fields={fields} name="speed" type="number" label="Custom speed" />
      <output id={id}>{String(speed)}</output>
    </div>
  );
};

defineWidget('Movement')(MovementWidget);
