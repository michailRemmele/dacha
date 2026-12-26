import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Labelled } from '..';

beforeAll(() => {
  global.ResizeObserver = class {
    observe(): void {}

    unobserve(): void {}

    disconnect(): void {}
  };
});

afterEach(() => {
  jest.useRealTimers();
});

test('only hovering the current caption shows help', () => {
  jest.useFakeTimers();
  const view = (description?: string): React.ReactElement => (
    <Labelled label="Delay" description={description}>
      <input />
    </Labelled>
  );

  const { rerender } = render(view('Before the first shot.'));
  const input = screen.getByRole('textbox', { name: 'Delay' });
  input.focus();
  act(() => {
    jest.advanceTimersByTime(800);
  });
  expect(screen.queryByRole('tooltip')).toBeNull();

  fireEvent.mouseEnter(screen.getByText('Delay'));
  act(() => {
    jest.advanceTimersByTime(600);
  });
  expect(screen.queryByRole('tooltip')).toBeNull();

  rerender(view('Between shots.'));
  act(() => {
    jest.advanceTimersByTime(200);
  });
  expect(screen.queryByRole('tooltip')).toBeNull();
  expect(input).toHaveFocus();

  fireEvent.mouseEnter(screen.getByText('Delay'));
  fireEvent.keyDown(input, { key: 'Escape' });
  act(() => {
    jest.advanceTimersByTime(800);
  });
  expect(screen.queryByRole('tooltip')).toBeNull();

  fireEvent.mouseLeave(screen.getByText('Delay'));
  fireEvent.mouseEnter(screen.getByText('Delay'));
  act(() => {
    jest.advanceTimersByTime(700);
  });
  expect(screen.getByRole('tooltip')).toHaveTextContent('Between shots.');

  rerender(view());
  expect(input).toHaveFocus();
  expect(screen.queryByRole('tooltip')).toBeNull();
});
