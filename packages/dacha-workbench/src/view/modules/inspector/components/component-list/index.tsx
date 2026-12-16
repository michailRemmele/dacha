import { useContext, useMemo, useCallback, FC } from 'react';
import { useTranslation } from 'react-i18next';
import type { ActorDefinition } from 'dacha';

import { useInspectorConfig } from '../../../../hooks/use-inspector-config';
import { EntityList } from '../entity-list';
import { SchemasContext } from '../../../../providers';
import { useConfig } from '../../../../hooks';

export const ComponentList: FC = () => {
  const { t } = useTranslation();

  const { path = [] } = useInspectorConfig();
  const { components: availableComponents } = useContext(SchemasContext);

  const { components = [] } = useConfig(path) as ActorDefinition;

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

  return (
    <EntityList
      path={path}
      entities={availableComponents}
      addedEntities={addedComponents}
      type="component"
      placeholder={t('inspector.componentList.addNew.button.title')}
      sort
      onCreate={handleCreate}
    />
  );
};
