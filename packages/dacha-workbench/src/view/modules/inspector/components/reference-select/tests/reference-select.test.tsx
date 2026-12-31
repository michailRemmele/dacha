import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from '../../../../../locales/en.json';
import { ReferenceSelect } from '..';

beforeAll(async () => {
  // The select schedules closing the popup using MessageChannel.
  Object.assign(global, {
    MessageChannel: class {
      port1 = { onmessage: (): void => {} };
      port2 = {
        postMessage: (): void => {
          setTimeout(this.port1.onmessage, 0);
        },
      };
    },
  });

  await createInstance()
    .use(initReactI18next)
    .init({
      lng: 'en',
      resources: { en: { translation: en } },
    });
});

const options = [
  { title: 'Door', value: 'door' },
  { title: 'Lever', value: 'b' },
];

describe('ReferenceSelect', () => {
  it('treats an empty ID as absent, searches by title and clears to null', async () => {
    const onChange = jest.fn();
    const view = (value: string): React.ReactElement => (
      <ReferenceSelect value={value} options={options} onChange={onChange} />
    );
    const { rerender } = render(view(''));
    expect(screen.getByText('[none]')).toBeVisible();
    const search = screen.getByRole('combobox');
    fireEvent.mouseDown(search);
    fireEvent.change(search, { target: { value: 'eve' } });
    const lever = await screen.findByText('Lever');
    expect(screen.queryByText('Door')).toBeNull();
    fireEvent.click(lever);
    expect(onChange).toHaveBeenCalledWith('b');

    await waitFor(() =>
      expect(search).toHaveAttribute('aria-expanded', 'false'),
    );
    rerender(view('b'));
    fireEvent.mouseDown(search);
    fireEvent.click(await screen.findByText('[none]'));
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it.each([
    { available: true, options },
    { available: false, options: [] },
  ])(
    'keeps an unknown ID and displays Missing with available=$available',
    (props) => {
      const onChange = jest.fn();
      render(<ReferenceSelect {...props} value="gone" onChange={onChange} />);

      expect(screen.getByText('Missing')).toBeVisible();
      expect(onChange).not.toHaveBeenCalled();
    },
  );
});
