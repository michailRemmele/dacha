import {
  useState,
  useMemo,
  useCallback,
  useEffect,
  createContext,
  FC,
  ReactElement,
} from 'react';

import { Animatable, type Field } from 'dacha';
import type { ActorRef } from '../../../../../../../../../project';
import type { Fields } from '../../../../../../../../../project/fields';
import { useFields } from '../../../../../../hooks/use-fields';
import { getByPath } from '../../../../../../../../../utils/get-by-path';
import type { InspectedEntity } from '../../types';

import { getEntityType } from './get-entity-type';
import type { EntityType } from './get-entity-type';
import { getParentState } from './get-parent-state';

export interface EntitySelection {
  paths: string[][];
}

interface AnimationEditorData {
  fields: Fields;
  inspectedEntity?: InspectedEntity;
  inspectEntity: (path: string[] | undefined) => void;
  selectEntities: (paths: string[][]) => void;
  entitySelection: EntitySelection;
}

interface AnimationEditorProviderProps {
  actor: ActorRef;
  schema: Field[];
  children: ReactElement | ReactElement[];
}

export const AnimationEditorContext = createContext<AnimationEditorData>(
  {} as AnimationEditorData,
);

export const AnimationEditorProvider: FC<AnimationEditorProviderProps> = ({
  actor,
  schema,
  children,
}): ReactElement | null => {
  const widget = useMemo(() => ({ fields: schema }), [schema]);
  const fields = useFields(
    { kind: 'component', actor, name: Animatable.componentName },
    widget,
  );
  const [inspectedEntity, setInspectedEntity] = useState<
    InspectedEntity | undefined
  >();
  const [entitySelection, setEntitySelection] = useState<EntitySelection>(
    () => ({
      paths: [],
    }),
  );

  useEffect(() => {
    const exists = (path: string[]): boolean =>
      getByPath(fields?.values, path) !== undefined;
    const paths = entitySelection.paths.filter(exists);
    if (inspectedEntity && !exists(inspectedEntity.path)) {
      const parent = getParentState(inspectedEntity.path);
      if (!paths.length && parent && exists(parent)) {
        paths.push(parent);
      }
      const path = paths.at(-1);
      const type = getEntityType(path);
      setInspectedEntity(type && path ? { path, type } : undefined);
      setEntitySelection({ paths });
    } else if (paths.length !== entitySelection.paths.length) {
      setEntitySelection({ paths });
    }
  }, [fields, entitySelection, inspectedEntity]);

  const inspectEntity = useCallback(
    (entityPath: string[] | undefined) => {
      // Try to pick parent state/substate if new path is undefined
      if (!entityPath) {
        const newEntityPath = getParentState(inspectedEntity?.path);
        if (newEntityPath) {
          setEntitySelection({ paths: [newEntityPath] });
          setInspectedEntity({
            path: newEntityPath,
            type: getEntityType(newEntityPath) as EntityType,
          });
          return;
        }
      }

      const type = getEntityType(entityPath);
      setInspectedEntity(
        type && entityPath ? { path: entityPath, type } : undefined,
      );
    },
    [inspectedEntity],
  );
  const selectEntities = useCallback((paths: string[][]) => {
    setEntitySelection({ paths });
  }, []);

  if (!fields) {
    return null;
  }
  return (
    <AnimationEditorContext.Provider
      value={{
        fields,
        inspectedEntity,
        inspectEntity,
        selectEntities,
        entitySelection,
      }}
    >
      {children}
    </AnimationEditorContext.Provider>
  );
};
