import { act, fireEvent, render, screen } from '@testing-library/react';

import { FilePicker } from '..';

test('a late file dialog result cannot replace a newer field value', async () => {
  let choose: (path: string) => void;
  const dialog = new Promise<string>((resolve) => {
    choose = resolve;
  });
  const onChange = jest.fn();
  const onAccept = jest.fn();
  const openDialog = jest.fn(() => dialog);
  const props = { onChange, onAccept, openDialog };

  const { rerender } = render(<FilePicker {...props} value="first.png" />);
  fireEvent.click(screen.getByRole('button'));
  expect(openDialog).toHaveBeenCalledTimes(1);
  rerender(<FilePicker {...props} value="newer.png" />);

  await act(async () => {
    choose('late.png');
    await dialog;
  });
  expect(onChange).not.toHaveBeenCalled();
  expect(onAccept).not.toHaveBeenCalled();
});
