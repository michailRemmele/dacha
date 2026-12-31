import { useContext, useState, type FC, type ReactElement } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { createInstance } from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';

import type { Editor } from '../../../../../../editor';
import { createTestEditor } from '../../../../../../editor/tests/create-test-editor';
import {
  openFieldTarget,
  type Fields,
  type WidgetField,
} from '../../../../../../editor/widget-fields';
import { ProjectSchemas } from '../../../../../../schema/project-schemas';
import type { WidgetProps } from '../../../../../../types/widget-schema';
import { EditorContext } from '../../../../../providers/editor-provider/editor-provider';
import { ThemeContext } from '../../../../../providers/theme-provider/contexts';
import { InspectedEntityContext } from '../../../../../providers/entity-explorer-provider/inspected';
import {
  HotkeysProvider,
  HotkeysScopeContext,
  HotkeysScopeProvider,
} from '../../../../../providers/hotkeys-provider';
import { useEditorCommands } from '../../../../../hooks/use-editor-commands';
import { useBlockUndoRedo } from '../../../../../hooks/use-block-undo-redo';
import { useEditorWidget } from '../../../../../hooks/use-editor-widget';
import { ColorPicker } from '../../../../../components';
import { ColorInput } from '../../color-input';
import { InputField } from '../../input-field';
import { TextInput } from '../../text-input';
import { SchemaForm } from '../../schema-form';
import { EditorWidget } from '..';

jest.mock('../../../../../components', () => ({
  ColorPicker: jest.fn(() => null),
}));
jest.mock('../../widget', () => ({ Widget: jest.fn() }));

const i18n = createInstance();
let undo: () => void;
let redo: () => void;
let paste: () => void;
let cut: () => void;

beforeAll(async () => {
  const subscribe = (): jest.Mock => jest.fn();
  Object.assign(window, {
    electron: {
      onUndo: (listener: () => void) => {
        undo = listener;
        return jest.fn();
      },
      onRedo: (listener: () => void) => {
        redo = listener;
        return jest.fn();
      },
      onCut: (listener: () => void) => {
        cut = listener;
        return jest.fn();
      },
      onCopy: subscribe,
      onPaste: (listener: () => void) => {
        paste = listener;
        return jest.fn();
      },
      onDelete: subscribe,
    },
  });

  // The dialog measures a scrollbar pseudo-element, which jsdom does not support.
  const { getComputedStyle } = window;
  jest
    .spyOn(window, 'getComputedStyle')
    .mockImplementation((element) => getComputedStyle(element));
  await i18n.use(initReactI18next).init({
    lng: 'en',
    resources: {
      en: {
        translation: { 'editorWidget.open': 'Open {{title}}' },
        game: { select: 'Select' },
      },
      fr: { game: { select: 'Choisir' } },
    },
  });
});

beforeEach(async () => {
  await i18n.changeLanguage('en');
});

interface StoryWidget {
  editor: Editor;
  chapters: { id: string; intro: { text: string } }[];
  mounted: jest.Mock;
  trigger: jest.Mock;
  pasted: jest.Mock;
  explorer: jest.Mock;
  list: WidgetField;
  window: ReturnType<typeof useEditorWidget>;
  invalid(): void;
  open(): void;
  select(id: string, name?: string): void;
  replaceEditor(): void;
  unmount(): void;
}

const setup = (Panel?: FC, InspectorPanel?: FC): StoryWidget => {
  const chapters = ['a', 'b'].map((id) => ({ id, intro: { text: id } }));
  const game = { systems: [{ name: 'Story', options: { chapters } }] };
  const editor = createTestEditor(game);
  const actor = {
    kind: 'actor',
    ref: { id: 'hero', context: { kind: 'scene', id: 's' } },
  } as const;
  const owner = { kind: 'system', name: 'Story' } as const;
  const trigger = jest.fn();
  const mounted = jest.fn();
  const pasted = jest.fn();
  const explorer = jest.fn();
  let current: ReturnType<typeof useEditorWidget>;
  let open: () => void;
  let source: Fields;
  let chapter = 'a';
  let label = 'title';
  let invalid: () => void;

  const Graph: FC = () => {
    const { t } = useTranslation();
    const [selected, select] = useState(false);
    const scope = useContext(HotkeysScopeContext);
    const theme = useContext(ThemeContext);
    const entity = useContext(InspectedEntityContext);
    current = useEditorWidget();
    const { fields } = current;
    const pasteTitle = (): void => {
      fields.edit((draft) => {
        pasted();
        draft.set('title', 'new');
      });
    };

    mounted(scope, theme, entity);
    useEditorCommands({ paste: selected ? undefined : pasteTitle });

    return (
      <>
        {Panel && <Panel />}
        <button onClick={() => select(true)}>{t('select')}</button>
        {selected && <output>{String(fields.values.id)}</output>}
        <EditorWidget fields={fields} editor={Graph} title="Nested">
          {trigger}
        </EditorWidget>
      </>
    );
  };

  const Table: FC = () => {
    const { close } = useEditorWidget();
    return <button onClick={close}>Done</button>;
  };

  const Story: FC<WidgetProps> = ({ fields }) => {
    source = fields;
    const list = fields.get('chapters');
    if (
      !Array.isArray(list.value) ||
      !list.value.some(({ id }) => id === chapter)
    ) {
      return null;
    }
    const row = list.item(chapter, {
      fields: [
        { type: 'string', name: label },
        { type: 'string', name: 'mode' },
        {
          type: 'string',
          name: 'caption',
          dependency: { name: 'mode', value: '^shown$' },
          deleteOnHide: label === 'title',
        },
      ],
      sections: { details: { defaultOpen: label === 'title' } },
    });

    return (
      <>
        {InspectorPanel && <InspectorPanel />}
        <EditorWidget fields={list.item(0)} editor={Graph} title="Invalid">
          {(actions) => {
            invalid = actions.open;
            return null;
          }}
        </EditorWidget>
        <EditorWidget fields={row} editor={Table} title="Table" />
        <EditorWidget fields={row} editor={Graph} title="Graph">
          {(actions) => {
            open = actions.open;
            return <button onClick={open}>Show graph</button>;
          }}
        </EditorWidget>
      </>
    );
  };

  const projectScope = {
    getTarget: () => 'project' as const,
    commands: { paste: explorer, cut: explorer },
  };
  const form = (session = editor): ReactElement => (
    <EditorContext.Provider value={session}>
      <HotkeysProvider>
        <HotkeysScopeProvider scope={projectScope}>
          <div role="tree" tabIndex={0} />
          <ThemeContext.Provider value="dark">
            <InspectedEntityContext.Provider value={actor}>
              <SchemaForm
                owner={owner}
                schema={{ view: Story }}
                namespace="game"
              />
            </InspectedEntityContext.Provider>
          </ThemeContext.Provider>
        </HotkeysScopeProvider>
      </HotkeysProvider>
    </EditorContext.Provider>
  );
  const view = render(form());

  return {
    unmount: view.unmount,
    editor,
    mounted,
    trigger,
    pasted,
    explorer,
    chapters,

    get invalid(): () => void {
      return invalid;
    },

    replaceEditor(): void {
      view.rerender(form(createTestEditor(game, editor.getSnapshot().schemas)));
    },

    get open(): () => void {
      return open;
    },

    get window(): ReturnType<typeof useEditorWidget> {
      return current;
    },

    get list(): WidgetField {
      return source.get('chapters');
    },

    select(id: string, name = label): void {
      chapter = id;
      label = name;
      view.rerender(form());
    },
  };
};

test('the first open wins, even before React renders the window', () => {
  const widget = setup();
  const button = screen.getByRole('button', { name: 'Open Table' });
  expect(widget.invalid).toThrow(/item\(id\)/);
  act(() => {
    widget.open();
    widget.open();
    button.click();
  });

  expect(screen.getAllByRole('dialog')).toHaveLength(1);
  expect(screen.getByText('Select')).toBeInTheDocument();
  expect(widget.trigger).not.toHaveBeenCalled();
  expect(widget.mounted).toHaveBeenCalledWith(
    expect.anything(),
    'dark',
    expect.objectContaining({ kind: 'actor' }),
  );

  const { close, fields } = widget.window;
  const edit = jest.fn();
  act(() => fields.get('title').set('Opening'));
  act(() => {
    close();
    undo();
    fields.edit(edit);
    close();
  });
  expect(edit).not.toHaveBeenCalled();
  expect(widget.list.item('a').values.title).toBe('Opening');
  expect(() => openFieldTarget(fields, widget.editor.getSnapshot())).toThrow(
    /current Inspector/,
  );

  button.focus();
  fireEvent.click(button);
  act(undo);
  fireEvent.click(screen.getByText('Done'));
  expect(widget.list.value).toEqual(widget.chapters);
  expect(button).toHaveFocus();
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('a trigger expires with its target or form, including before the first render', () => {
  const widget = setup();
  const first = widget.open;
  act(() => {
    first();
    widget.select('b');
  });
  expect(widget.mounted).not.toHaveBeenCalled();
  expect(screen.queryByRole('dialog')).toBeNull();

  widget.select('a');
  act(first);
  expect(screen.queryByRole('dialog')).toBeNull();
  act(widget.open);
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  widget.select('b');
  expect(screen.queryByRole('dialog')).toBeNull();

  act(widget.open);
  const upper = document.createElement('dialog');
  upper.open = true;
  upper.tabIndex = -1;
  document.body.append(upper);
  upper.focus();
  widget.replaceEditor();
  expect(upper).toHaveFocus();
  upper.remove();
  expect(screen.queryByRole('dialog')).toBeNull();

  const second = widget.open;
  widget.unmount();
  act(second);
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('a duplicate ID blocks mounting and revokes an already open editor', () => {
  const widget = setup();
  const duplicate = (): void => widget.list.append(widget.chapters[0]);
  act(() => {
    widget.open();
    duplicate();
  });
  expect(widget.mounted).not.toHaveBeenCalled();
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(widget.open).toThrow(/Duplicate/);
  act(undo);
  act(widget.open);
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  const onUndo = jest.spyOn(widget.editor, 'undo');
  act(() => {
    duplicate();
    undo();
  });
  expect(onUndo).not.toHaveBeenCalled();
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('Undo restores the chapter without reviving its editor or edits', () => {
  const widget = setup();
  act(widget.open);
  const { fields, close } = widget.window;
  const text = fields.get('intro').object().get('text');
  const edit = jest.fn();
  screen.getByText('Select').focus();
  act(() => {
    widget.list.remove('a');
    fields.edit(edit);
  });
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByRole('tree')).toHaveFocus();
  act(() => widget.editor.undo());
  const restored = widget.editor.getSnapshot();
  act(() => {
    fields.edit(edit);
    text.set('late');
    close();
  });
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(edit).not.toHaveBeenCalled();
  expect(widget.editor.getSnapshot()).toBe(restored);
  act(() => widget.editor.redo());
  expect(widget.list.value).toEqual(widget.chapters.slice(1));
});

test.each(['removal', 'schema reload'])(
  'a picker cannot reach a new opening after %s',
  async (reason) => {
    const widget = setup();
    act(widget.open);
    const { fields, close } = widget.window;
    const [scope] = widget.mounted.mock.lastCall!;
    const original = scope.getTarget();
    const oldPaste = scope.commands.paste;
    let resolve!: (value: string) => void;
    const promise = new Promise<string>((done) => {
      resolve = done;
    });
    const picker = promise.then(fields.get('intro').object().get('text').set);
    fireEvent.click(screen.getByText('Select'));
    act(() => widget.list.move('a', 'b'));
    expect(screen.getByText('a')).toBeInTheDocument();
    if (reason === 'removal') {
      act(() => widget.list.remove('a'));
      expect(screen.queryByRole('dialog')).toBeNull();
      act(() => widget.editor.undo());
    }
    act(() => widget.editor.undo());
    if (reason === 'schema reload') {
      const edit = jest.fn();
      act(() => {
        widget.editor.reconcile([], new ProjectSchemas());
        fields.edit(edit);
      });
      expect(edit).not.toHaveBeenCalled();
    }
    expect(screen.queryByRole('dialog')).toBeNull();

    act(widget.open);
    const button = screen.getByText('Select');
    const [reopened] = widget.mounted.mock.lastCall!;
    expect(reopened).not.toBe(scope);
    expect(reopened.getTarget()).toEqual(original);
    expect(scope.getTarget()).toBe('blocked');
    button.focus();
    const before = widget.editor.getSnapshot();
    await act(async () => {
      oldPaste();
      resolve('late');
      await picker;
      close();
    });
    expect(button).toHaveFocus();
    expect(widget.editor.getSnapshot()).toBe(before);
    act(() => widget.editor.redo());
    expect(widget.list.value).toEqual([...widget.chapters].reverse());
    expect(button).toHaveFocus();
    expect(widget.pasted).not.toHaveBeenCalled();
    act(paste);
    expect(widget.pasted).toHaveBeenCalledTimes(1);
    expect(widget.window.fields.values.title).toBe('new');
  },
);

test('the same target keeps focus, selection and scope as its presentation changes', async () => {
  const widget = setup();
  act(widget.open);
  const button = screen.getByText('Select');
  button.focus();
  fireEvent.click(button);
  const [scope] = widget.mounted.mock.lastCall!;
  const before = widget.editor.getSnapshot();
  widget.select('a', 'name');
  await act(async () => {
    await i18n.changeLanguage('fr');
  });
  expect(widget.editor.getSnapshot()).toBe(before);
  expect(widget.window.fields.schema[0].name).toBe('name');
  expect(widget.window.fields.sections?.details.defaultOpen).toBe(false);
  expect(button).toHaveTextContent('Choisir');

  act(() => widget.window.fields.get('name').set('New title'));
  act(() => widget.editor.undo(scope.getTarget()));
  expect(widget.window.fields.values.name).toBeUndefined();
  act(() => widget.editor.redo(scope.getTarget()));
  expect(widget.window.fields.values.name).toBe('New title');
  expect(widget.mounted.mock.lastCall![0]).toBe(scope);
  expect(screen.getByText('a')).toBeInTheDocument();
  expect(button).toHaveFocus();

  act(widget.window.close);
});

test('saved setters follow the current chapter rules and keep local object rules', () => {
  const widget = setup();
  act(widget.open);
  act(() =>
    widget.window.fields.edit((draft) => {
      draft.set('mode', 'shown');
      draft.set('caption', 'Introduction');
      draft.set('intro', { mode: 'shown', caption: 'Local' });
    }),
  );

  const { fields } = widget.window;
  const intro = fields.get('intro').object({ fields: fields.schema });
  const hideChapter = fields.get('mode').set;
  const hideIntro = intro.get('mode').set;

  // Only the chapter switches to deleteOnHide=false.
  widget.select('a', 'name');
  act(() => hideChapter('hidden'));
  act(() => hideIntro('hidden'));

  expect(widget.window.fields.values).toMatchObject({
    mode: 'hidden',
    caption: 'Introduction',
  });
  expect(widget.window.fields.values.intro).toEqual({ mode: 'hidden' });
});

test('unavailable commands stay local, including after a selection change or close', () => {
  const widget = setup();
  act(widget.open);
  act(cut);
  act(paste);
  expect(widget.pasted).toHaveBeenCalledTimes(1);

  fireEvent.click(screen.getByText('Select'));
  act(paste);
  act(() => {
    widget.window.close();
    paste();
  });
  expect(widget.pasted).toHaveBeenCalledTimes(1);
  expect(widget.explorer).not.toHaveBeenCalled();
  act(paste);
  expect(widget.explorer).toHaveBeenCalledTimes(1);
});

test('two simultaneous command registrations in one editor are an error', () => {
  const Duplicate: FC = () => {
    useEditorCommands({});
    return null;
  };

  const widget = setup(Duplicate);
  expect(() => act(widget.open)).toThrow(/Only one useEditorCommands/);
});

test('independent history locks release on false and on unmount', () => {
  const Lock: FC = () => {
    useBlockUndoRedo(true);
    return null;
  };

  const InspectorPanel: FC = () => {
    const [mounted, setMounted] = useState(true);
    return (
      <>
        {mounted && <Lock />}
        <button onClick={() => setMounted(false)}>Unmount lock</button>
      </>
    );
  };

  const Panel: FC = () => {
    const [active, setActive] = useState(true);
    useBlockUndoRedo(active);
    return <button onClick={() => setActive(!active)}>Toggle lock</button>;
  };

  const widget = setup(Panel, InspectorPanel);
  act(widget.open);
  act(paste);
  fireEvent.click(screen.getByText('Toggle lock'));
  act(undo);
  expect(widget.window.fields.values.title).toBe('new');
  fireEvent.click(screen.getByText('Unmount lock'));
  act(undo);
  expect(widget.window.fields.values.title).toBeUndefined();

  fireEvent.click(screen.getByText('Toggle lock'));
  act(redo);
  expect(widget.window.fields.values.title).toBeUndefined();
  act(widget.window.close);
  act(redo);
  expect(widget.list.item('a').values.title).toBe('new');
});

test('losing the target before close skips the active input, even before React renders', () => {
  const accept = jest.fn();
  const Panel: FC = () => {
    const { fields } = useEditorWidget();
    return (
      <InputField
        field={fields.get('title')}
        component={TextInput}
        onAccept={accept}
      />
    );
  };

  const widget = setup(Panel);
  act(widget.open);
  const input = screen.getByRole('textbox');
  fireEvent.change(input, { target: { value: 'Draft' } });
  const { close } = widget.window;
  act(() => {
    widget.list.remove('a');
    close();
    fireEvent.blur(input);
  });
  expect(accept).not.toHaveBeenCalled();
  act(undo);
  expect(widget.list.value).toEqual(widget.chapters);
  act(redo);
  expect(widget.list.value).toEqual(widget.chapters.slice(1));
});

test('close accepts a draft once even if blur follows before unmount', () => {
  const accepted = jest.fn();
  const Panel: FC = () => {
    const { fields } = useEditorWidget();
    return (
      <InputField
        field={fields.get('title')}
        component={TextInput}
        onAccept={accepted}
      />
    );
  };

  const widget = setup(Panel);
  act(widget.open);
  const input = screen.getByRole('textbox');
  fireEvent.change(input, { target: { value: 'Draft' } });
  const { close } = widget.window;
  act(() => {
    close();
    fireEvent.blur(input);
    close();
  });
  expect(accepted).toHaveBeenCalledTimes(1);
  expect(widget.list.item('a').values.title).toBe('Draft');
  act(undo);
  expect(widget.list.value).toEqual(widget.chapters);
});

test.each(['palette', 'window', 'removal'])(
  'the active color is consumed at most once on %s close',
  (reason) => {
    const accepted = jest.fn();
    const Panel: FC = () => {
      const { fields } = useEditorWidget();
      return (
        <InputField
          field={fields.get('color')}
          component={ColorInput}
          onAccept={accepted}
        />
      );
    };

    const widget = setup(Panel);
    act(widget.open);
    const { close } = widget.window;
    const [picker] = jest.mocked(ColorPicker).mock.lastCall!;
    act(() => {
      picker.onChange?.('#123456');
      if (reason === 'palette') {
        picker.onOpenChange?.(false);
      } else if (reason === 'removal') {
        widget.list.remove('a');
      }
      close();
      picker.onOpenChange?.(false);
      close();
    });

    act(undo);
    const before = widget.editor.getSnapshot();
    act(() => {
      picker.onChange?.('#abcdef');
      picker.onOpenChange?.(false);
    });
    expect(widget.editor.getSnapshot()).toBe(before);
    act(redo);
    if (reason === 'removal') {
      expect(accepted).not.toHaveBeenCalled();
      expect(widget.list.value).toEqual(widget.chapters.slice(1));
    } else {
      expect(accepted.mock.calls).toEqual([['#123456']]);
      expect(widget.list.item('a').values.color).toBe('#123456');
    }
  },
);
