import React from 'react';
import {
  defineWidget,
  EditorWidget,
  Field,
  useEditorCommands,
  useEditorWidget,
  type WidgetProps,
} from 'dacha-workbench';

import { Pages } from './pages';

const ChapterEditor = (): React.ReactElement => {
  const [pages, showPages] = React.useState(false);

  if (pages) {
    return <Pages />;
  }

  return (
    <>
      <button onClick={() => showPages(true)}>Pages</button>
      <Graph />
    </>
  );
};

const Graph = (): React.ReactElement => {
  const { fields, close } = useEditorWidget();
  const [selected, select] = React.useState(false);
  const title = fields.get('title');
  useEditorCommands({
    copy: () => select(true),
    paste: selected ? (): void => title.set('Copy') : undefined,
    delete: () => select(false),
  });

  return (
    <>
      <Field fields={fields} name="title" type="string" />
      <Field fields={fields} name="body" type="textarea" />
      <Field fields={fields} name="size" type="number" />
      <Field fields={fields} name="color" type="color" />
      <input aria-label="Preview" readOnly value={String(title.value)} />
      <div role="textbox" aria-label="Notes" contentEditable />
      <button onClick={() => select(!selected)}>
        {selected ? 'Selected' : 'Select'}
      </button>
      <button
        onClick={() => {
          close();
          close();
        }}
      >
        Done
      </button>
    </>
  );
};

const StoryWidget = ({ fields }: WidgetProps): React.ReactElement => {
  const chapters = fields.get('chapters');
  return (
    <>
      <output>{JSON.stringify(chapters.value)}</output>
      <button onClick={() => fields.get('revision').set(1)}>
        {fields.values.revision ? 'Published' : 'Publish'}
      </button>
      <button onClick={() => chapters.remove('a')}>Remove chapter</button>
      {Array.isArray(chapters.value) && chapters.value.length > 0 && (
        <EditorWidget
          fields={chapters.item('a')}
          editor={ChapterEditor}
          title="Graph"
        />
      )}
    </>
  );
};

defineWidget('Story')(StoryWidget);
