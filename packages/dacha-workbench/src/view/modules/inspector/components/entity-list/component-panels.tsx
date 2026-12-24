import type { FC } from 'react';

import { NewItemTracker } from '../new-item-tracker';
import { EntityPanel } from './entity-panel';
import { RemovedComponent } from './removed-component';
import type { ComponentTarget, Entity } from './types';

interface ComponentPanelsProps {
  panels: Entity[];
  target: ComponentTarget;
  active: Set<string>;
}

export const ComponentPanels: FC<ComponentPanelsProps> = ({
  panels,
  target,
  active,
}) => (
  <NewItemTracker>
    {panels.map((entity) =>
      active.has(entity.id) ? (
        <EntityPanel key={entity.id} entity={entity} target={target} />
      ) : (
        <RemovedComponent
          key={`removed:${entity.id}`}
          actor={target.actor}
          entity={entity}
        />
      ),
    )}
  </NewItemTracker>
);
