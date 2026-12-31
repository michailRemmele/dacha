import { useMemo } from 'react';
import type { ResolvedActorDefinition } from 'dacha';

import type { Published } from '../../../../../../../project/types';
import { useProject } from '../../../../../../hooks';
import type { SelectOption } from '../../../../../../../types/inputs';
import type { ActorContext } from '../../../../../../../project';

export interface ReferenceOptions {
  options: SelectOption<string>[];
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
}): SelectOption<string> => ({
  title: name,
  value: id,
});

const collectActors = (
  actors: Published<ResolvedActorDefinition[]>,
  parentTitle: string | undefined,
  options: SelectOption<string>[],
): SelectOption<string>[] => {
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
  const templates = useProject((project) => project.templates.all);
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

export const useActorOptions = (context?: ActorContext): ReferenceOptions => {
  const hierarchy = useProject((project) =>
    context ? project.findActors(context) : undefined,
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
