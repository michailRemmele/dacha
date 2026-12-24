import { useContext } from 'react';
import { InspectedEntityContext } from '../../../../providers/entity-explorer-provider/inspected';
import { getActorRef } from '../../../../../project/selection/references';
import type { ActorRef } from '../../../../../project';

export function useActor(): ActorRef | undefined {
  return getActorRef(useContext(InspectedEntityContext));
}
