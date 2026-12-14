import type { GameDefinition } from 'dacha';
import fixture from '../../../../tests/fixtures/template-overrides.json';

export const templateProject: GameDefinition = structuredClone(fixture);
const village = templateProject.scenes[0];
const secondHouse = village.actors.find((actor) => actor.id === 'house-2');
const smoke = templateProject.templates
  .find((template) => template.id === 'torch')
  ?.children?.find((child) => child.id === 'n-smoke');
if (!secondHouse?.overrides || !smoke?.components)
  throw new Error('Expected the shared house and torch fixture');

const variantFlame = templateProject.templates.find(
  (actor) => actor.id === 'lit-house',
)?.overrides?.['n-torch/n-fire']?.components?.Sprite;
if (!variantFlame) throw new Error('Expected the shared variant flame');
variantFlame.opacity = 0.65;

const marker = {
  id: 'marker',
  name: 'Marker',
  children: [],
  components: [
    {
      name: 'Shape',
      config: {
        type: 'rectangle',
        size: { x: 24, y: 24 },
        fill: '#fff',
        sortOffset: { x: 0, y: 0 },
        sortingLayer: 'editor-layer-2',
      },
    },
  ],
};
// Keep Beacon at the canvas center and the other actors in its house outside the hit area.
secondHouse.overrides[''] = {
  components: { Transform: { offset: { x: 200, y: 0 } } },
};
secondHouse.overrides['n-side-torch/n-smoke'] = {
  name: 'Beacon',
  components: { Transform: { offset: { x: -200, y: 0 } } },
  addedComponents: marker.components,
};
smoke.components.push({
  name: 'KeyboardControl',
  config: {
    inputEventBindings: [
      { id: 'key', key: 'KeyE', eventType: 'Light', attrs: [] },
    ],
  },
});
village.actors.push({
  id: 'observer',
  name: 'Observer',
  children: [],
  components: [{ name: 'Target', config: { targetId: '' } }],
});
templateProject.templates.push(marker);
templateProject.scenes.push({ id: 'empty', name: 'Empty scene', actors: [] });
