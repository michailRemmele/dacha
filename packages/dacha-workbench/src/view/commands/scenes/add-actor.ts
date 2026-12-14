import { t } from 'i18next';
import type { ActorDefinition } from 'dacha';

import { uuid } from '../../../utils/uuid';
import { getUniqueName } from '../../../utils/get-unique-name';
import { getTransformConfig } from '../../../utils/get-transform-config';
import { resolveHierarchyDestination } from '../../../actor-config/hierarchy-destination';
import { appendHierarchyValues } from '../hierarchy-values';
import type { ThunkFn } from '../../hooks/use-commander';

export const addActor =
  (
    destinationPath: string[],
    nameKey = 'explorer.scenes.actionBar.actor.new.title',
  ): ThunkFn =>
  (dispatch, getState) => {
    const destination = resolveHierarchyDestination(getState, destinationPath);
    if (!destination) {
      return;
    }
    const child: ActorDefinition = {
      id: uuid(),
      name: getUniqueName(t(nameKey), destination.visibleChildren),
      components: [getTransformConfig()],
      children: [],
    };
    dispatch(appendHierarchyValues(destination.savedListPath, [child]));
  };
