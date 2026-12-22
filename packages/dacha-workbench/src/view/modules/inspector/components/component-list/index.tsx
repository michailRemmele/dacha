import { useContext, useMemo, useCallback, FC } from 'react';
import { useTranslation } from 'react-i18next';

import { arraysEqual } from '../../../../../utils/arrays-equal';
import { useActor } from '../../hooks/use-actor';
import { EntityList } from '../entity-list';
import { SchemasContext } from '../../../../providers';
import { useProject } from '../../../../hooks';

export const ComponentList: FC = () => {
  const { t } = useTranslation();

  const actor = useActor();
  const { components: availableComponents } = useContext(SchemasContext);

  const { active, removed } = useProject(
    (project) => {
      const binding =
        actor && project.findActors(actor.context)?.find(actor.id);
      if (!binding) {
        return { active: [], removed: [] };
      }

      return {
        active: binding.actor.components.map((component) => component.name),
        removed: project.getRemovedComponents(binding.ref),
      };
    },
    (a, b) =>
      arraysEqual(a.active, b.active) && arraysEqual(a.removed, b.removed),
  );

  const activeComponents = useMemo(() => new Set(active), [active]);

  const handleCreate = useCallback((name: string, filepath: string) => {
    window.electron.createComponent(name, filepath);
  }, []);

  if (!actor) {
    return null;
  }

  return (
    <EntityList
      entities={availableComponents}
      addedEntities={activeComponents}
      removedComponents={removed}
      target={{ kind: 'component', actor }}
      placeholder={t('inspector.componentList.addNew.button.title')}
      onCreate={handleCreate}
    />
  );
};
