import { FC } from 'react';

import { NewItemTracker } from '../new-item-tracker';

import { EntityPanel } from './entity-panel';

import type { Entity, EntityTarget } from './types';

export interface PanelsProps {
  panels: Entity[];
  target: EntityTarget;
}

export const Panels: FC<PanelsProps> = ({ panels, target }) => (
  <NewItemTracker resetKey={target.kind}>
    {panels.map((entity) => (
      <EntityPanel key={entity.id} entity={entity} target={target} />
    ))}
  </NewItemTracker>
);
