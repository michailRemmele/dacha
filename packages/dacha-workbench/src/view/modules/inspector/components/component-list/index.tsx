import { useContext, useMemo, useCallback, FC } from 'react';
import { useTranslation } from 'react-i18next';

import { useActor } from '../../hooks/use-actor';
import { EntityList } from '../entity-list';
import { SchemasContext } from '../../../../providers';
import { useProject } from '../../../../hooks';

export const ComponentList: FC = () => {
  const { t } = useTranslation();

  const actor = useActor();
  const { components: availableComponents } = useContext(SchemasContext);

  const components =
    useProject(
      (project) =>
        actor &&
        project.findActors(actor.context)?.find(actor.id)?.actor.components,
    ) ?? [];

  const addedComponents = useMemo(
    () =>
      components.reduce(
        (acc, component) => acc.add(component.name),
        new Set<string>(),
      ),
    [components],
  );

  const handleCreate = useCallback((name: string, filepath: string) => {
    window.electron.createComponent(name, filepath);
  }, []);

  if (!actor) {
    return null;
  }

  return (
    <EntityList
      entities={availableComponents}
      addedEntities={addedComponents}
      target={{ kind: 'component', actor }}
      placeholder={t('inspector.componentList.addNew.button.title')}
      sort
      onCreate={handleCreate}
    />
  );
};
