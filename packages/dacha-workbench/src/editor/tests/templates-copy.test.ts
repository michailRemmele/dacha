import { DefineComponent } from 'dacha';
import type { TemplateDefinition } from 'dacha';

import fixture from '../../../../../tests/fixtures/template-overrides.json';
import type { Published } from '../../project/types';
import { createTestSchemas } from './create-test-schemas';
import { createTestEditor } from './create-test-editor';

@DefineComponent({
  name: 'Spawner',
  fields: [{ name: 'creature', type: 'template' }],
})
class Spawner {}

const projectSchemas = createTestSchemas({ Spawner });

const project = {
  templates: [
    {
      id: 'hive',
      name: 'Hive',
      components: [{ name: 'Spawner', config: { creature: 'creature' } }],
      children: [],
    },
    { id: 'creature', name: 'Creature', components: [], children: [] },
  ],
  scenes: [],
};

const copy = (ids: string[]): Published<TemplateDefinition>[] => {
  const editor = createTestEditor(project, projectSchemas);
  editor.execute((draft) => draft.templates.copy(ids));
  return editor.getSnapshot().templates.all.slice(2);
};

const creatureOf = (template: Published<TemplateDefinition>): unknown =>
  template.components?.[0].config.creature;

describe('templates copy', () => {
  it('points a copied hive at the creature copied with it', () => {
    const [hive, creature] = copy(['hive', 'creature']);

    expect(creature.id).not.toBe('creature');
    expect(creatureOf(hive)).toBe(creature.id);
  });

  it('copies a variant and its base together while preserving relative override targets', () => {
    const editor = createTestEditor(fixture, projectSchemas);
    editor.execute((draft) => draft.templates.copy(['lit-house', 'house']));
    const [variant, base] = editor
      .getSnapshot()
      .templates.all.slice(fixture.templates.length);
    expect(base.id).not.toBe('house');
    expect(variant.id).not.toBe('lit-house');
    expect(variant.templateId).toBe(base.id);
    expect(variant.overrides).toEqual(fixture.templates[0].overrides);
    expect(base.children).toEqual(fixture.templates[1].children);
  });

  it('keeps the original creature when only the hive is copied', () => {
    const [hive] = copy(['hive']);

    expect(creatureOf(hive)).toBe('creature');
  });
});
