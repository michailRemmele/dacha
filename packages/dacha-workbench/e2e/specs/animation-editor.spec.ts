import { test, expect } from '../fixtures';
import type { Editor } from '../pages/editor';

const openAnimationEditor = async ({
  explorer,
  window,
}: Editor): Promise<void> => {
  await explorer.openTab('Assets');
  await explorer.expand('Animation');
  await explorer.select('Player animation');
  await window.getByRole('button', { name: 'Open Animation Editor' }).click();
};

test.describe('empty project', () => {
  test.use({
    game: {
      startSceneId: 's',
      scenes: [{ id: 's', name: 'Empty', actors: [] }],
      assets: [],
      templates: [],
      systems: [],
      globalOptions: [],
    },
  });

  test('copying an animation and renaming its state are separate history steps', async ({
    editor,
  }) => {
    const { explorer, window } = editor;
    await explorer.openTab('Assets');
    await explorer.addAsset('Animation');
    await explorer.selectBranch(['Animation', 'animation']);
    const open = window.getByRole('button', { name: 'Open Animation Editor' });
    const dialog = window.getByRole('dialog', { name: 'Animation Editor' });
    const close = dialog.getByRole('button', { name: 'Close', exact: true });
    await open.click();
    await expect(dialog).toBeVisible();
    const settings = await editor.openSettings('grid');
    await settings.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(settings).toBeHidden();
    await editor.undo();
    await expect(explorer.nodes('animation')).toBeVisible();
    await dialog.getByTitle('Add New State').click();
    await close.click();

    await explorer.copy();
    await explorer.paste();
    await explorer.select('animation 2');
    await open.click();
    await dialog.getByText('State', { exact: true }).first().click();
    const name = dialog.getByRole('textbox', { name: 'Name' });
    await name.fill('Run');
    await name.press('Enter');
    await close.click();

    await editor.save();
    await expect
      .poll(async () => (await editor.readProject()).assets)
      .toMatchObject([
        { name: 'animation', data: { states: [{ name: 'State' }] } },
        { name: 'animation 2', data: { states: [{ name: 'Run' }] } },
      ]);
    const { assets } = await editor.readProject();
    expect(assets[1].id).not.toBe(assets[0].id);

    await editor.undo();
    await open.click();
    await expect(
      dialog.getByText('State', { exact: true }).first(),
    ).toBeVisible();
    await expect(dialog.getByText('Run', { exact: true })).toHaveCount(0);
    await close.click();

    await editor.undo();
    await expect(explorer.nodes('animation 2')).toHaveCount(0);
    await editor.save();
    await expect
      .poll(async () => (await editor.readProject()).assets)
      .toEqual([assets[0]]);

    await editor.redo();
    await explorer.select('animation 2');
    await open.click();
    await expect(
      dialog.getByText('State', { exact: true }).first(),
    ).toBeVisible();
    await editor.redo();
    await expect(dialog.getByText('Run', { exact: true })).toBeVisible();
    await close.click();

    await editor.save();
    await expect
      .poll(async () => (await editor.readProject()).assets)
      .toEqual(assets);
  });
});

test('Settings blocks history and returns it to the animation editor', async ({
  editor,
}) => {
  const errors = editor.collectErrors();
  await openAnimationEditor(editor);
  const dialog = editor.window.getByRole('dialog', {
    name: 'Animation Editor',
  });
  const state = dialog.getByText('State', { exact: true });
  await expect(dialog).toBeVisible();
  await expect(state).toHaveCount(0);
  await dialog.getByTitle('Add New State').click();
  await expect(state).toBeVisible();

  const settings = await editor.openSettings('grid');
  await expect(settings).toBeVisible();
  await editor.undo();
  await settings.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(settings).toBeHidden();
  await expect(state).toBeVisible();

  await editor.clickMenuItem('Edit', 'Undo');
  await expect(state).toHaveCount(0);
  await editor.redo();
  await expect(state).toBeVisible();
  expect(errors).toEqual([]);
});

test('Escape cancels the animation field draft before closing the editor', async ({
  editor,
}) => {
  const { window } = editor;
  await openAnimationEditor(editor);
  const dialog = window.getByRole('dialog', { name: 'Animation Editor' });
  await dialog.getByText('Run', { exact: true }).click();
  const looped = dialog.getByRole('checkbox');
  await looped.click();
  await expect(looped).toBeFocused();
  await editor.clickMenuItem('Edit', 'Undo');
  await expect(looped).not.toBeChecked();
  await editor.redo();
  await expect(looped).toBeChecked();

  const speed = dialog.getByRole('spinbutton').first();
  await speed.selectText();
  await speed.pressSequentially('25');
  await speed.press('ControlOrMeta+z');
  await expect(speed).toHaveValue('1');
  await editor.clickMenuItem('Edit', 'Redo');
  await expect(speed).toHaveValue('25');
  await speed.press('Enter');

  await speed.fill('30');
  await speed.press('Escape');
  await expect(speed).toHaveValue('25');
  await expect(speed).toBeFocused();
  await editor.pressHistoryShortcut('undo');
  await expect(speed).toHaveValue('1');
  await expect(looped).toBeChecked();

  await window.keyboard.press('Escape');
  await expect(
    window.getByRole('button', { name: 'Open Animation Editor' }),
  ).toBeFocused();
});

test('screenshot: animation editor open', async ({ editor }) => {
  await openAnimationEditor(editor);

  const dialog = editor.window.getByRole('dialog', {
    name: 'Animation Editor',
  });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveScreenshot('animation-editor-open.png');
});

test('reopening an animation keeps both directions of history for its initial state', async ({
  editor,
}) => {
  await openAnimationEditor(editor);
  const dialog = editor.window.getByRole('dialog', {
    name: 'Animation Editor',
  });
  const close = dialog.getByRole('button', { name: 'Close', exact: true });
  const open = editor.window.getByRole('button', {
    name: 'Open Animation Editor',
  });
  const state = dialog.getByText('State', { exact: true }).first();
  const initial = dialog.getByTitle('Set as initial');
  const marker = dialog
    .getByText('(Initial State)', { exact: true })
    .locator('..');

  await dialog.getByTitle('Add New State').click();
  await state.click();
  await initial.click();
  await expect(marker).toHaveText('State(Initial State)');
  await close.click();
  await editor.undo();

  await open.click();
  await expect(marker).toContainText('Idle');
  await editor.undo();
  await expect(state).toHaveCount(0);
  await expect(initial).toBeDisabled();
  await editor.redo();
  await expect(state).toBeVisible();
  await editor.redo();
  await expect(marker).toHaveText('State(Initial State)');

  await state.click();
  await dialog
    .locator('header')
    .filter({ has: editor.window.getByTitle('Add New State') })
    .getByTitle('Delete')
    .click();
  await expect(marker).toHaveCount(0);
  await close.click();
  await editor.save();

  await expect
    .poll(async () => {
      const game = await editor.readProject();
      const machine = game.assets.find((asset) => asset.kind === 'animation');
      return machine?.data.initialState;
    })
    .toBe('');
});

test('a frame moved into a copied animation can be deleted separately', async ({
  editor,
}) => {
  await openAnimationEditor(editor);
  const dialog = editor.window.getByRole('dialog', {
    name: 'Animation Editor',
  });
  const states = dialog
    .locator('header')
    .filter({ has: editor.window.getByTitle('Add New State') });
  const timeline = dialog
    .locator('header')
    .filter({ has: editor.window.getByTitle('Add New Frame') });
  const first = dialog.getByText('Frame 0', { exact: true });
  const last = dialog.getByText('Frame 3', { exact: true });

  await dialog.getByText('Run', { exact: true }).click();
  await states.getByTitle('Copy').click();
  await first.click();
  await states.getByTitle('Paste').click();
  await first.click();
  await timeline.getByTitle('Cut').click();
  await dialog.getByText('Run 2', { exact: true }).click();
  await first.click();
  await editor.clickMenuItem('Edit', 'Paste');
  await expect(last).toBeVisible();
  await expect(dialog.getByText('Run 3', { exact: true })).toHaveCount(0);

  await last.click();
  await expect(last).toHaveAttribute('aria-pressed', 'true');
  await expect(first).toHaveAttribute('aria-pressed', 'false');
  await editor.clickMenuItem('Edit', 'Delete');
  await expect(last).toHaveCount(0);
  await expect(first).toBeVisible();
  await editor.undo();
  await expect(last).toBeVisible();
  await expect(last).toHaveAttribute('aria-pressed', 'false');
  await first.click({ modifiers: ['Shift'] });
  await expect(dialog.locator('[aria-pressed="true"]')).toHaveCount(1);

  await editor.undo();
  await expect(last).toHaveCount(0);
  await expect(editor.explorer.nodes('Player animation')).toBeVisible();
});

test('Edit pastes the Idle frame into Run and reopening lets the author undo it', async ({
  editor,
}) => {
  await openAnimationEditor(editor);
  const { window, explorer } = editor;
  const dialog = window.getByRole('dialog', { name: 'Animation Editor' });
  const run = dialog.getByText('Run', { exact: true });
  const left = dialog.getByText('Left (x: -1)', { exact: true });
  const pasted = dialog.getByRole('button', { name: 'Frame 3', exact: true });

  await explorer.expand('Idle');
  await left.click();
  await explorer.collapse('Idle');
  await expect(left).toBeHidden();
  await dialog.getByRole('button', { name: 'Frame 0', exact: true }).click();
  await expect(left).toBeVisible();
  await expect(dialog.getByText('Field 1', { exact: true })).toBeVisible();
  await explorer.collapse('Idle');
  await expect(left).toBeHidden();
  await dialog.getByRole('button', { name: 'Frame 1', exact: true }).click();
  await expect(left).toBeVisible();
  await editor.clickMenuItem('Edit', 'Copy');
  await run.click();
  await expect(pasted).toHaveCount(0);
  await editor.clickMenuItem('Edit', 'Paste');
  await expect(pasted).toBeVisible();

  await window.keyboard.press('Escape');
  const open = window.getByRole('button', { name: 'Open Animation Editor' });
  await expect(open).toBeFocused();
  await open.click();
  await run.click();
  await expect(pasted).toBeVisible();
  await editor.undo();
  await expect(pasted).toHaveCount(0);
  await editor.redo();
  await expect(pasted).toBeVisible();
});

test.describe('substates with branch-local IDs', () => {
  const states = ['Idle', 'Walk'].map((name) => ({
    name,
    id: name,
    type: 'group',
    speed: 1,
    pickMode: '1D',
    pickProps: { x: 'x' },
    transitions: [],
    substates: ['Left', 'Right'].map((id, x) => ({
      id,
      name: name + ' ' + id,
      x,
      timeline: { looped: false, frames: [] },
    })),
  }));

  test.use({
    game: {
      startSceneId: 's',
      scenes: [{ id: 's', name: 'Empty', actors: [] }],
      assets: [
        {
          id: 'player',
          name: 'Player animation',
          kind: 'animation',
          data: { initialState: 'Idle', states },
        },
      ],
      templates: [],
      systems: [],
      globalOptions: [],
    },
  });

  test('one Undo restores both groups after moving a selection with colliding IDs', async ({
    editor,
  }) => {
    await openAnimationEditor(editor);
    const { window, explorer } = editor;
    const dialog = window.getByRole('dialog', { name: 'Animation Editor' });
    const left = dialog.getByRole('treeitem', { name: 'Idle Left (x: 0)' });
    const right = dialog.getByRole('treeitem', { name: 'Idle Right (x: 1)' });
    const walk = dialog.getByRole('treeitem', { name: 'Walk', exact: true });
    const readStates = async (): Promise<typeof states> =>
      (await editor.readProject()).assets[0].data.states as typeof states;

    await explorer.expand('Idle');
    await left.click();
    await right.click({ modifiers: ['ControlOrMeta'] });
    await expect(dialog.getByRole('treeitem', { selected: true })).toHaveCount(
      2,
    );
    await explorer.dragInto(left, walk);
    await editor.save();
    await expect
      .poll(async () => (await readStates())[1].substates)
      .toHaveLength(4);
    const [source, target] = await readStates();
    expect(source.substates).toEqual([]);
    expect(target.substates.slice(0, 2)).toEqual(states[1].substates);
    expect(target.substates.slice(2).map((item) => item.name)).toEqual([
      'Idle Left',
      'Idle Right',
    ]);
    expect(new Set(target.substates.map((item) => item.id)).size).toBe(4);

    await editor.undo();
    await editor.save();
    await expect.poll(readStates).toEqual(states);
  });
});
