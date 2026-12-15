import type { Published } from '../../../../../../../project/types';

import { useMemo } from 'react';
import type { ResolvedActorDefinition } from 'dacha';

import { useProject } from '../../../../../../hooks';
import type { SelectOption } from '../../../../../../../types/inputs';

import { getSceneIdByPath } from '../../../../../../../utils/entity-paths/get-scene-id-by-path';

export interface ReferenceOptions {
  options: SelectOption[];
  /** `false` when the field has nothing to offer here */
  available: boolean;
}

const ACTOR_PATH_SEPARATOR = ' / ';

const toOption = ({
  id,
  name,
}: {
  id: string;
  name: string;
}): SelectOption => ({
  title: name,
  value: id,
});

const collectActors = (
  actors: Published<ResolvedActorDefinition[]>,
  parentTitle: string | undefined,
  options: SelectOption[],
): SelectOption[] => {
  actors.forEach((actor) => {
    const title = parentTitle
      ? `${parentTitle}${ACTOR_PATH_SEPARATOR}${actor.name}`
      : actor.name;
    options.push({ title, value: actor.id });
    collectActors(actor.children ?? [], title, options);
  });
  return options;
};

const NOT_AVAILABLE: ReferenceOptions = { options: [], available: false };

export const useAssetOptions = (kind: string | undefined): ReferenceOptions => {
  const assets = useProject((project) => project.assets.all);
  return useMemo(
    () => ({
      available: true,
      options: (assets ?? [])
        .filter((asset) => asset.kind === kind)
        .map(toOption),
    }),
    [assets, kind],
  );
};

export const useTemplateOptions = (): ReferenceOptions => {
  const templates = useProject((project) => project.game.templates);
  return useMemo(
    () => ({ available: true, options: (templates ?? []).map(toOption) }),
    [templates],
  );
};

export const useSceneOptions = (): ReferenceOptions => {
  const scenes = useProject((project) => project.scenes.all);
  return useMemo(
    () => ({ available: true, options: (scenes ?? []).map(toOption) }),
    [scenes],
  );
};

export const useActorOptions = (fieldPath: string[]): ReferenceOptions => {
  const sceneId = getSceneIdByPath(fieldPath);
  const hierarchy = useProject((project) =>
    sceneId ? project.findActors(sceneId) : undefined,
  );
  return useMemo(
    () =>
      hierarchy
        ? {
            available: true,
            options: collectActors(hierarchy.roots, undefined, []),
          }
        : NOT_AVAILABLE,
    [hierarchy],
  );
};
