import { useContext, useMemo, useCallback, FC } from 'react';
import { useTranslation } from 'react-i18next';

import { EntityList } from '../entity-list';
import { SchemasContext } from '../../../../providers';
import { useProject, useEditor } from '../../../../hooks';

export const SystemList: FC = () => {
  const { t } = useTranslation();
  const editor = useEditor();

  const { systems: availableSystems } = useContext(SchemasContext);

  const systems = useProject((project) => project.systems.all);

  const addedSystems = useMemo(
    () =>
      systems.reduce((acc, system) => acc.add(system.name), new Set<string>()),
    [systems],
  );

  const handleDragEntity = useCallback(
    (from: number, to: number) => {
      editor.execute((project) => project.systems.move(systems[from].name, to));
    },
    [systems, editor],
  );

  const handleCreate = useCallback((name: string, filepath: string) => {
    window.electron.createSystem(name, filepath);
  }, []);

  return (
    <EntityList
      entities={availableSystems}
      addedEntities={addedSystems}
      target={{ kind: 'system' }}
      placeholder={t('inspector.systemList.addNew.button.title')}
      draggable
      onDragEntity={handleDragEntity}
      onCreate={handleCreate}
    />
  );
};
