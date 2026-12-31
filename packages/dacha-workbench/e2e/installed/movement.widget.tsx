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
  FieldRow,
  Icon,
  LabelledRangeInput,
  RangeInput,
  ReferenceSelect,
  SortableList,
  Tree,
  type TreeNode,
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

const presets = [
  { title: 'Walk', value: 'walk', speed: 60 },
  { title: 'Run', value: 'run', speed: 120 },
] as const;

type Preset = (typeof presets)[number];

const nodes: readonly TreeNode<Preset>[] = presets.map((value) => ({
  key: value.value,
  title: value.title,
  value,
}));

const SpeedEditor = (): React.ReactElement => {
  const { fields, close } = useEditorWidget();
  const [locked, setLocked] = React.useState(false);
  const [preset, setPreset] = React.useState<string | null>(null);
  const range = {
    value: Number(fields.values.speed),
    min: 0,
    max: 200,
    step: 5,
  };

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
      <FieldRow label="Preset" description="Movement mode" descriptionId="mode">
        <ReferenceSelect
          aria-describedby="mode"
          value={preset}
          options={presets}
          onChange={setPreset}
        />
      </FieldRow>
      <RangeInput {...range} aria-label="Preview" />
      <LabelledRangeInput label="Preset speed" {...range} />
      <Icon className="preset-icon" icon={<svg />} size={18} />
      <SortableList
        items={presets}
        getKey={(item) => {
          // @ts-expect-error The list infers a numeric speed from readonly items.
          void (item.speed satisfies string);
          return item.value;
        }}
        renderItem={(item, _, handle) => (
          <div>
            {handle}
            {item.speed}
          </div>
        )}
        onMove={(from) => setPreset(presets[from].value)}
      />
      <Tree
        treeData={nodes}
        selection={presets.filter((item) => item.value === preset)}
        itemKey={(item) => {
          // @ts-expect-error The tree callback receives a preset, not a string.
          void (item satisfies string);
          return item.value;
        }}
        onSelect={(items) => setPreset(items[0]?.value ?? null)}
      />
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
