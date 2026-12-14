import type { TemplateDefinition } from 'dacha';

import { moveByPaths } from '../move-by-paths';
import { runCommand } from '../../tests/run-command';

const template = (
  id: string,
  children: TemplateDefinition[] = [],
): TemplateDefinition => ({ id, name: id, components: [], children });

const project = {
  templates: [
    template('enemy', [
      template('weapon', [template('scope')]),
      template('hand'),
    ]),
    template('boss'),
  ],
  scenes: [
    {
      id: 'level',
      name: 'Level',
      actors: [
        { id: 'enemy-1', name: 'Enemy', templateId: 'enemy', overrides: {} },
      ],
    },
  ],
};

const WEAPON = ['templates', 'id:enemy', 'children', 'id:weapon'];
const BOSS_CHILDREN = ['templates', 'id:boss', 'children'];
const HAND_CHILDREN = [
  'templates',
  'id:enemy',
  'children',
  'id:hand',
  'children',
];

describe('templates moveByPaths', () => {
  it('moves a template with its children and keeps their ids', () => {
    const store = runCommand(project, moveByPaths([WEAPON], HAND_CHILDREN));

    expect(store.get(WEAPON)).toBeUndefined();
    expect(
      store.get([...HAND_CHILDREN, 'id:weapon', 'children', 'id:scope']),
    ).toBeDefined();
  });

  it('keeps instances derived from the edited template', () => {
    const store = runCommand(project, moveByPaths([WEAPON], HAND_CHILDREN));
    expect(store.get(['scenes'])).toEqual(project.scenes);
  });

  it('keeps template nodes inside their source template', () => {
    const store = runCommand(project, moveByPaths([WEAPON], BOSS_CHILDREN));
    expect(store.get(['templates'])).toEqual(project.templates);
  });

  it('does not move a template into its own child', () => {
    const store = runCommand(
      project,
      moveByPaths([['templates', 'id:enemy']], [...WEAPON, 'children']),
    );

    expect(store.get(['templates'])).toEqual(project.templates);
  });
});
