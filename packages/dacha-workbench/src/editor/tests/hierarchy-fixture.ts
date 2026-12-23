import { ReferenceWalker, type ActorDefinition } from 'dacha';

import type { ActorContext } from '../../project';

const scene = (id: string) => ({ kind: 'scene', id }) as const;

export const template = (id: string) => ({ kind: 'template', id }) as const;

export const actor = (context: ActorContext, id: string) =>
  ({ kind: 'actor', ref: { context, id } }) as const;

export const plain = (
  id: string,
  children: ActorDefinition[] = [],
): ActorDefinition => ({ id, name: 'Actor', components: [], children });

export const instance = (
  id: string,
  templateId = 'torch',
  overrides: Record<string, object> = {},
): ActorDefinition => ({ id, name: id, templateId, overrides });

export const torch = plain('torch', [plain('torch'), plain('constructor')]);
export const host = instance('host', 'torch', {
  torch: { addedChildren: [instance('local')] },
});

export const from = scene('from');
export const to = scene('to');
export const root = actor(from, 'root');
export const parent = actor(to, 'host/torch');

export const data = {
  assets: [],
  globalOptions: [],
  systems: [],
  templates: [torch],
  scenes: [
    { id: 'from', name: 'From', actors: [plain('root', [plain('leaf')])] },
    { id: 'to', name: 'To', actors: [host] },
  ],
  startSceneId: 'from',
};

export const walker = new ReferenceWalker([]);
