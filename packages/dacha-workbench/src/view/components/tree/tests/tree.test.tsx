import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { Tree } from '../exports';
import type { TreeNode } from '../types';

jest.mock('../../../../persistent-storage', () => ({ persistentStorage: {} }));

interface Entry {
  branch: string;
  id: string;
}

const itemKey = ({ branch, id }: Entry): string => JSON.stringify([branch, id]);
const first = { branch: 'a', id: '1' };
const second = { branch: 'b', id: '1' };

const nodes: readonly TreeNode<Entry>[] = [first, second].map((value) => ({
  key: value.branch,
  title: value.branch,
  children: [{ key: itemKey(value), value, title: 'Entry ' + value.branch }],
}));

const row = (title: string): HTMLElement =>
  screen.getByText(title).closest('[role="treeitem"]')!;

test('revealing a row in another branch keeps the current selection', async () => {
  const props = { treeData: nodes, itemKey, selection: [first] };
  const { rerender } = render(<Tree {...props} activeKey={itemKey(first)} />);
  await screen.findByText('Entry a');
  rerender(<Tree {...props} activeKey={itemKey(second)} />);
  await screen.findByText('Entry b');
  expect(row('Entry a')).toHaveAttribute('aria-selected', 'true');
  expect(row('Entry b')).toHaveAttribute('aria-selected', 'false');
});

test('toggling the last selected item off clears inspection', async () => {
  const onSelect = jest.fn();
  const onInspect = jest.fn();
  render(
    <Tree
      treeData={nodes}
      itemKey={itemKey}
      selection={[first]}
      activeKey={itemKey(first)}
      onSelect={onSelect}
      onInspect={onInspect}
    />,
  );
  fireEvent.click(await screen.findByText('Entry a'), { ctrlKey: true });
  expect(onSelect).toHaveBeenCalledWith([]);
  expect(onInspect).toHaveBeenCalledWith(undefined);
});

test('controlled expansion only changes when the owner accepts a request', async () => {
  const onExpand = jest.fn();
  const props = { treeData: nodes, itemKey, selection: [], onExpand };
  const { rerender } = render(
    <Tree {...props} expandedKeys={[]} activeKey={itemKey(first)} />,
  );
  rerender(<Tree {...props} expandedKeys={[]} activeKey={itemKey(second)} />);
  expect(onExpand).not.toHaveBeenCalled();
  fireEvent.doubleClick(screen.getByText('b'));
  expect(onExpand).toHaveBeenCalledWith(['b']);
  expect(row('b')).toHaveAttribute('aria-expanded', 'false');
  rerender(<Tree {...props} expandedKeys={['b']} activeKey={itemKey(first)} />);
  await screen.findByText('Entry b');
  expect(row('a')).toHaveAttribute('aria-expanded', 'false');
  expect(onExpand).toHaveBeenCalledTimes(1);
});

test('disabled and unselectable rows cannot enter a range selection', () => {
  const onSelect = jest.fn();
  const options = ['start', 'disabled', 'heading', 'end'].map((value) => ({
    key: value,
    title: value,
    value,
    disabled: value === 'disabled',
    selectable: value !== 'heading',
  }));
  render(
    <Tree
      treeData={options}
      itemKey={(item) => item}
      selection={[]}
      onSelect={onSelect}
      draggable
    />,
  );
  fireEvent.click(screen.getByText('disabled'));
  expect(onSelect).not.toHaveBeenCalled();
  expect(row('disabled')).not.toHaveAttribute('draggable', 'true');
  fireEvent.click(screen.getByText('start'));
  fireEvent.click(screen.getByText('end'), { shiftKey: true });
  expect(onSelect).toHaveBeenLastCalledWith(['start', 'end']);
});
