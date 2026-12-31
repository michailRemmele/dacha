import path from 'node:path';
import type { Locator } from '@playwright/test';

import { test, expect } from '../fixtures';
import type { Editor } from '../pages/editor';

const chapter = {
  id: 'a',
  pages: ['p1', 'p2', 'p3'].map((id) => ({ id, text: id })),
  title: 'Intro',
  body: 'Hello',
  color: '#ffffff',
  size: 12,
};

test.use({
  extension: path.join(__dirname, '../fixtures/story'),
  game: {
    startSceneId: 's',
    scenes: [
      {
        id: 's',
        name: 'Level',
        actors: [
          {
            id: 'a',
            name: 'Player',
            children: [],
            components: [{ name: 'Story', config: { chapters: [chapter] } }],
          },
        ],
      },
    ],
    assets: [],
    templates: [],
    systems: [],
    globalOptions: [],
  },
});

interface Graph {
  dialog: Locator;
  open: Locator;
  close: Locator;
  done: Locator;
  title: Locator;
  body: Locator;
  output: Locator;
  selected: Locator;
}

const graph = ({ window, inspector }: Editor): Graph => {
  const dialog = window.getByRole('dialog', { name: 'Graph' });
  return {
    dialog,
    open: window.getByRole('button', { name: 'Open Graph' }),
    close: dialog.getByRole('button', { name: 'Close', exact: true }),
    done: dialog.getByText('Done', { exact: true }),
    title: dialog.getByRole('textbox', { name: 'Title' }),
    body: dialog.getByRole('textbox', { name: 'Body' }),
    output: inspector.panel('Story').locator('output'),
    selected: dialog.getByText('Selected', { exact: true }),
  };
};

// Programmatic close and changes outside the modal must not first blur the field.
const activate = (button: Locator): Promise<void> =>
  button.evaluate((element: HTMLElement) => element.click());

test.beforeEach(async ({ editor }) => {
  await editor.explorer.selectBranch(['Level', 'Player']);
  await editor.inspector.expand('Story');
  await graph(editor).open.click();
  await expect(graph(editor).dialog).toBeVisible();
});

test('Settings keeps commands above a publishing editor and keeps focus if its target disappears', async ({
  editor,
}) => {
  const { dialog, selected, title, output } = graph(editor);
  await editor.clickMenuItem('Edit', 'Copy');
  await expect(selected).toBeVisible();
  await editor.clickMenuItem('Edit', 'Paste');
  await expect(title).toHaveValue('Copy');
  const settings = await editor.openSettings('grid');
  const close = settings.getByRole('button', { name: 'Close', exact: true });
  await close.focus();
  await activate(editor.window.getByText('Publish', { exact: true }));
  await expect(
    editor.window.getByText('Published', { exact: true }),
  ).toBeVisible();
  await editor.pressHistoryShortcut('undo');
  await editor.clickMenuItem('Edit', 'Delete');
  await editor.undo();
  await expect(selected).toBeVisible();
  await expect(title).toHaveValue('Copy');
  await expect(
    editor.window.getByText('Published', { exact: true }),
  ).toBeVisible();
  await close.click();
  await expect(settings).toBeHidden();
  await editor.clickMenuItem('Edit', 'Delete');
  await expect(selected).toHaveCount(0);

  await editor.openSettings('grid');
  await close.focus();
  await activate(editor.window.getByText('Remove chapter'));
  await expect(dialog).toHaveCount(0);
  await expect(close).toBeFocused();
  await close.click();
  await expect(settings).toBeHidden();
  await editor.undo();
  await expect(output).toContainText('Copy');
  await expect(dialog).toHaveCount(0);
  await editor.redo();
  await expect(output).toHaveText('[]');
});

test('Escape closes the editor with the latest multiline text', async ({
  editor,
}) => {
  const { body, open, output } = graph(editor);
  await body.fill('Two\nlines');
  await body.press('Escape');
  await expect(open).toBeFocused();
  await expect(output).toHaveText(
    JSON.stringify([{ ...chapter, body: 'Two\nlines' }]),
  );
  await editor.undo();
  await expect(output).toHaveText(JSON.stringify([chapter]));
});

for (const mode of ['close button', 'close()'] as const) {
  test(`the ${mode} commits each active field as one undoable step`, async ({
    editor,
  }) => {
    const { title, body, dialog, open, close, done, output } = graph(editor);
    const dismiss = async (): Promise<void> => {
      if (mode === 'close()') {
        await activate(done);
      } else {
        await close.click();
      }
      await expect(open).toBeFocused();
    };

    const finish = async (expected: typeof chapter): Promise<void> => {
      await dismiss();
      await expect(output).toHaveText(JSON.stringify([expected]));
      await editor.undo();
      await expect(output).toHaveText(JSON.stringify([chapter]));
      await editor.redo();
      await expect(output).toHaveText(JSON.stringify([expected]));
      await editor.undo();
      await expect(output).toHaveText(JSON.stringify([chapter]));
      await open.click();
    };

    await title.fill('Draft');
    await finish({ ...chapter, title: 'Draft' });
    await body.fill('Two\nlines');
    await finish({ ...chapter, body: 'Two\nlines' });
    await dialog.getByRole('spinbutton').fill('13');
    await finish({ ...chapter, size: 13 });
    await dialog.locator('.ant-color-picker-color-block-inner').click();
    const hex = editor.window.locator('.ant-popover').getByRole('textbox');
    await hex.fill('112233');
    await finish({ ...chapter, color: 'rgb(17,34,51)' });
    await dialog.getByRole('spinbutton').fill('');
    await dismiss();
    await expect(output).toHaveText(JSON.stringify([chapter]));
    await editor.redo();
    await expect(output).toContainText('rgb(17,34,51)');
  });
}

test('removing the chapter discards the active draft and focuses Explorer', async ({
  editor,
}) => {
  const { title, body, dialog, open, output } = graph(editor);
  const remove = async (): Promise<void> => {
    await activate(editor.window.getByText('Remove chapter'));
    await expect(dialog).toHaveCount(0);
    await expect(editor.window.getByRole('tree').first()).toBeFocused();
    await editor.undo();
    await expect(output).toHaveText(JSON.stringify([chapter]));
  };

  await title.fill('Lost');
  await remove();
  await open.click();
  await body.fill('Lost');
  await remove();
  await open.click();
  await dialog.locator('.ant-color-picker-color-block-inner').click();
  await editor.window
    .locator('.ant-popover')
    .getByRole('textbox')
    .fill('112233');
  await remove();
  await editor.redo();
  await expect(output).toHaveText('[]');
});

test('text history stays in the focused field until Enter or Escape', async ({
  editor,
}) => {
  const { title, body, dialog, output, open } = graph(editor);
  await title.fill('Accepted');
  await title.press('Enter');
  await body.focus();
  await editor.undo();
  await expect(title).toHaveValue('Accepted');
  await body.press('x');
  await editor.pressHistoryShortcut('undo');
  await expect(body).toHaveValue(chapter.body);
  await editor.clickMenuItem('Edit', 'Redo');
  await expect(body).toHaveValue('xHello');
  const notes = dialog.getByRole('textbox', { name: 'Notes' });
  await notes.focus();
  await editor.undo();
  await expect(body).toHaveValue('xHello');
  await notes.press('y');
  await editor.clickMenuItem('Edit', 'Undo');
  await expect(notes).toHaveText('');
  await editor.pressHistoryShortcut('redo');
  await expect(notes).toHaveText('y');
  await dialog.getByRole('textbox', { name: 'Preview' }).focus();
  await editor.undo();
  await expect(body).toHaveValue(chapter.body);
  await dialog.getByText('Select', { exact: true }).focus();
  await editor.undo();
  await expect(title).toHaveValue(chapter.title);
  await title.fill('Discard');
  await title.press('Escape');
  await expect(title).toHaveValue(chapter.title);
  await expect(title).toBeFocused();
  await title.press('Escape');
  await expect(open).toBeFocused();
  await expect(output).toHaveText(JSON.stringify([chapter]));
});

const openPages = async (editor: Editor): Promise<Locator> => {
  const { dialog } = graph(editor);
  await dialog.getByText('Pages', { exact: true }).click();
  return dialog;
};

const startSorting = async (handle: Locator): Promise<void> => {
  await handle.press('Space');
  await expect(handle).toHaveAttribute('aria-pressed', 'true');
  // The keyboard sensor starts listening in the next task.
  await handle.evaluate(
    () => new Promise<void>((resolve) => setTimeout(resolve, 0)),
  );
};

const expectRowBelow = async (row: Locator, other: Locator): Promise<void> => {
  await expect
    .poll(async () => {
      const current = await row.boundingBox();
      const previous = await other.boundingBox();
      return current && previous && current.y >= previous.y + previous.height;
    })
    .toBe(true);
};

test('sortable rows move by original indices with pointer and keyboard', async ({
  editor,
}) => {
  const dialog = await openPages(editor);
  const row = dialog.getByTestId('p1').first();
  const handle = row.getByRole('button');
  const input = row.getByRole('textbox');
  const order = dialog.getByTestId('order');
  const moves = dialog.getByTestId('moves');
  const { mouse, keyboard } = editor.window;

  await input.fill('Edited');
  await input.press('Enter');
  const last = dialog.getByTestId('p3');
  await handle.hover();
  await mouse.down();
  await last.getByRole('button').hover();

  await expectRowBelow(row, last);
  await editor.clickMenuItem('Edit', 'Copy');
  await expect(dialog.getByTestId('copies')).toHaveText('1');
  await mouse.up();
  await expect(order).toHaveText('p2,p3,p1');
  await expect(moves).toHaveText('0,2');
  await expect(input).toHaveValue('Edited');
  await editor.undo();
  await expect(order).toHaveText('p1,p2,p3');
  await expect(input).toHaveValue('Edited');

  await startSorting(handle);
  await keyboard.press('ArrowDown');
  await expectRowBelow(row, dialog.getByTestId('p2'));
  await keyboard.press('Space');
  await expect(order).toHaveText('p2,p1,p3');
  await expect(moves).toHaveText('0,2;0,1');
  await expect(handle).toBeFocused();
});

test('sortable rows consume Escape and release history after cancel or unmount', async ({
  editor,
}) => {
  const dialog = await openPages(editor);
  const row = dialog.getByTestId('p1').first();
  const handle = row.getByRole('button');
  const input = row.getByRole('textbox');
  const { keyboard } = editor.window;

  await input.fill('Edited');
  await startSorting(handle);
  await keyboard.press('ArrowDown');
  await editor.undo();
  await expect(input).toHaveValue('Edited');
  await keyboard.press('Escape');
  await expect(handle).not.toHaveAttribute('aria-pressed', 'true');
  await expect(dialog.getByTestId('moves')).toBeEmpty();
  await editor.undo();
  await expect(input).toHaveValue('p1');

  await handle.hover();
  await editor.window.mouse.down();
  await dialog.getByTestId('p3').getByRole('button').hover();
  await expect(handle).toHaveAttribute('aria-pressed', 'true');
  await keyboard.press('Escape');
  await editor.window.mouse.up();
  await expect(dialog.getByTestId('moves')).toBeEmpty();

  await startSorting(handle);
  await editor.redo();
  await expect(input).toHaveValue('p1');
  await editor.clickMenuItem('Edit', 'Paste');
  await expect(handle).toHaveCount(0);
  await editor.redo();
  await expect(graph(editor).output).toContainText('Edited');
  await keyboard.press('Escape');
  await expect(graph(editor).open).toBeFocused();
});

test('sortable rows ignore unchanged positions and external reorders or removals', async ({
  editor,
}) => {
  const dialog = await openPages(editor);
  const handle = dialog.getByTestId('p1').getByRole('button');
  const { keyboard } = editor.window;

  await handle.click();
  await expect(dialog.getByTestId('moves')).toBeEmpty();

  for (const [command, order] of [
    ['Cut', 'p1,p3,p2'],
    ['Delete', 'p1,p2'],
  ]) {
    await startSorting(handle);
    await keyboard.press('ArrowDown');
    await editor.clickMenuItem('Edit', command);
    await expect(dialog.getByTestId('order')).toHaveText(order);
    await keyboard.press('Space');
    await expect(handle).not.toHaveAttribute('aria-pressed', 'true');
  }
  await expect(dialog.getByTestId('moves')).toBeEmpty();
  await editor.undo();
  await expect(dialog.getByTestId('order')).toHaveText('p1,p3,p2');
});

test('tree drag blocks history until Escape and reports game values on drop', async ({
  editor,
}) => {
  const dialog = await openPages(editor);
  const source = dialog.getByRole('treeitem', { name: 'intro' });
  const target = dialog.getByRole('treeitem', { name: 'appendix' });
  const input = dialog.getByTestId('p1').getByRole('textbox');
  const { mouse, keyboard } = editor.window;
  await input.fill('Edited');
  await input.press('Enter');
  await source.click();
  await source.hover();
  await mouse.down();
  await target.hover();
  await editor.undo();
  await expect(input).toHaveValue('Edited');
  await keyboard.press('Escape');
  await mouse.up();
  await editor.undo();
  await expect(input).toHaveValue('p1');

  await dialog
    .getByRole('treeitem', { name: 'outro' })
    .click({ modifiers: ['ControlOrMeta'] });
  await expect(dialog.getByRole('treeitem', { selected: true })).toHaveCount(2);
  await editor.explorer.dragInto(source, target);
  await expect(graph(editor).output).toContainText('intro,outro to appendix');
  await editor.undo();
  await expect(graph(editor).output).toHaveText(JSON.stringify([chapter]));
});
