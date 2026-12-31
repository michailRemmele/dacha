import { getUniqueName } from '../get-unique-name';

describe('Utils -> getUniqueName()', () => {
  it('preserves spaces and increments the whole numeric suffix', () => {
    const names = [
      { name: 'New pose 2' },
      { name: 'New pose 3' },
      { name: 'Pose 9007199254740992' },
    ];

    expect(getUniqueName('New pose 2', names)).toBe('New pose 4');
    expect(getUniqueName('Pose 9007199254740992', names)).toBe(
      'Pose 9007199254740993',
    );
  });

  it('Returns unique name', () => {
    const parent = [
      { name: 'abc' },
      { name: 'abc 1' },
      { name: 'abc 10' },
      { name: 'abc 20' },
      { name: 'abc 000303' },
      { name: 'cba1' },
    ];

    expect(getUniqueName('abc', parent)).toBe('abc 2');
    expect(getUniqueName('abc 1', parent)).toBe('abc 2');
    expect(getUniqueName('abc 2', parent)).toBe('abc 2');
    expect(getUniqueName('abc 20', parent)).toBe('abc 21');
    expect(getUniqueName('abc 303', parent)).toBe('abc 303');
    expect(getUniqueName('abc 000303', parent)).toBe('abc 304');

    expect(getUniqueName('cba', parent)).toBe('cba');
  });
});
