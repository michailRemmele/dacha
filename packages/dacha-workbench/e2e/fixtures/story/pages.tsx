import React from 'react';
import {
  Field,
  SortableList,
  Tree,
  useEditorCommands,
  useEditorWidget,
} from 'dacha-workbench';

interface Page {
  id: string;
  text: string;
}

const paths = ['intro', 'outro', 'appendix'].map((chapter) => ({
  chapter,
  id: '1',
}));
const itemKey = (page: (typeof paths)[number]): string =>
  JSON.stringify([page.chapter, page.id]);
const treeData = paths.map((value) => ({
  key: itemKey(value),
  title: value.chapter,
  value,
}));

export const Pages = (): React.ReactElement => {
  const { fields } = useEditorWidget();
  const pages = fields.get('pages');
  const items = pages.value as readonly Page[];
  const [moves, setMoves] = React.useState<string[]>([]);
  const [visible, setVisible] = React.useState(true);
  const [selection, setSelection] = React.useState<typeof paths>([]);
  const [copies, setCopies] = React.useState(0);

  useEditorCommands({
    copy: () => setCopies((count) => count + 1),
    cut: () => pages.move(1, 2),
    delete: () => pages.remove('p3'),
    paste: () => setVisible(false),
  });

  return (
    <>
      <output data-testid="copies">{copies}</output>
      <output data-testid="moves">{moves.join(';')}</output>
      <output data-testid="order">
        {items.map((page) => page.id).join(',')}
      </output>
      {visible && (
        <SortableList
          items={items}
          getKey={(page) => page.id}
          renderItem={(page, _index, handle) => (
            <div data-testid={page.id}>
              {handle}
              <Field fields={pages.item(page.id)} name="text" type="string" />
            </div>
          )}
          onMove={(from, to) => {
            setMoves((previous) => [...previous, from + ',' + to]);
            pages.move(from, to);
          }}
        />
      )}
      <Tree
        treeData={treeData}
        itemKey={itemKey}
        selection={selection}
        onSelect={setSelection}
        draggable
        onDrop={(sources, target) => {
          const chapters = sources.map((source) => source.chapter);
          fields.get('title').set(chapters.join(',') + ' to ' + target.chapter);
        }}
      />
    </>
  );
};
