jest.mock('antd', () => jest.requireActual('./antd-mock'));
jest.mock('../use-reference-options', () => ({
  useTemplateOptions: (): unknown => ({
    available: true,
    options: [
      { title: 'A', value: 'a' },
      { title: 'B', value: 'b' },
      { title: 'C', value: 'c' },
    ],
  }),
}));

import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';

import { TemplateField } from '..';

describe('reference fields after a schema change', () => {
  it('keeps a single id as the first entry when the field becomes a list', () => {
    const onChange = jest.fn();
    render(
      <TemplateField value="a" multiple label="Prefabs" onChange={onChange} />,
    );

    expect(screen.getAllByLabelText('entry')).toHaveLength(1);
    fireEvent.change(screen.getByLabelText('add'), { target: { value: 'b' } });
    expect(onChange).toHaveBeenCalledWith(['a', 'b']);
  });

  it('shows the first id of a stored list when the field becomes single', () => {
    render(
      <TemplateField value={['b', 'c']} label="Prefab" onChange={jest.fn()} />,
    );

    expect((screen.getByLabelText('entry') as HTMLSelectElement).value).toBe(
      'b',
    );
  });
});
