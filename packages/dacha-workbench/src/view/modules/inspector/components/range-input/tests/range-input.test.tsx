import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { LabelledRangeInput } from '..';

test('a labelled slider reports each step and accepts the value on key release', () => {
  const onChange = jest.fn();
  const onAccept = jest.fn();
  const props = {
    label: 'Speed',
    min: 2,
    max: 10,
    step: 2,
    onChange,
    onAccept,
  };
  const { rerender } = render(<LabelledRangeInput {...props} value={6} />);

  const slider = screen.getByRole('slider', { name: 'Speed' });
  fireEvent.keyDown(slider, { keyCode: 39 });
  expect(onChange).toHaveBeenCalledWith(8);
  expect(onAccept).not.toHaveBeenCalled();

  rerender(<LabelledRangeInput {...props} value={8} />);
  fireEvent.keyUp(slider, { keyCode: 39 });
  expect(onAccept).toHaveBeenCalledTimes(1);
});
