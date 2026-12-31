import React from 'react';
import {
  defineWidget,
  EditorWidget,
  useBlockUndoRedo,
  useEditorCommands,
  useEditorWidget,
  type EditorCommands,
  type EditorWidgetProps,
  type FieldDraft,
  Field,
  useExtension,
  type WidgetProps,
  type WidgetSchema,
} from 'dacha-workbench';

type CheckIcon<Name extends WidgetSchema['icon']> = Name;

export type KnownIcon = CheckIcon<'Heart'>;
// @ts-expect-error The package must preserve the set of supported icons.
export type UnknownIcon = CheckIcon<'MissingWorkbenchIcon'>;

const increaseSpeed = (draft: FieldDraft): void => {
  draft.set('speed', Number(draft.get('speed')) + 5);
};

const SpeedEditor = (): React.ReactElement => {
  const { fields, close } = useEditorWidget();
  const [locked, setLocked] = React.useState(false);
  const commands: EditorCommands = {
    paste: () => fields.edit(increaseSpeed),
    delete: undefined,
  };
  useEditorCommands(commands);
  useBlockUndoRedo(locked);

  return (
    <div
      data-testid="speed-editor"
      style={{ height: '100%', overflow: 'auto' }}
    >
      <button onClick={() => fields.edit(increaseSpeed)}>Increase speed</button>
      <button onClick={() => setLocked(!locked)}>
        {locked ? 'Unlock' : 'Lock'}
      </button>
      <button onClick={close}>Done</button>
      <div style={{ height: '150%' }}>{String(fields.values.speed)}</div>
    </div>
  );
};

const MovementWidget = ({ fields }: WidgetProps): React.ReactElement => {
  const id = React.useId();
  const { modules } = useExtension();
  const speed = fields.get('speed').value;
  const props: EditorWidgetProps = {
    fields,
    editor: SpeedEditor,
    title: 'Speed',
  };

  return (
    <div data-testid="movement-widget" data-modules={modules.length}>
      <Field fields={fields} name="speed" type="number" label="Custom speed" />
      <output id={id}>{String(speed)}</output>
      <EditorWidget {...props} />
      <EditorWidget {...props} width={480} height="50vh">
        {({ open }) => <button onClick={open}>Compact view</button>}
      </EditorWidget>
    </div>
  );
};

defineWidget('Movement')(MovementWidget);
