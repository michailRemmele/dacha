import {
  useState,
  useMemo,
  useCallback,
  useEffect,
  createContext,
  FC,
  ReactElement,
} from 'react';

import { Animation, type Field } from 'dacha';
import type { Fields } from '../../../../../../../../../project/fields';
import { useHistoryHotkeys } from '../../../../../../../../hooks/use-history-hotkeys';
import { useFields } from '../../../../../../hooks/use-fields';
import { getByPath } from '../../../../../../../../../utils/get-by-path';
import {
  getParentState,
  resolveSelection,
  type InspectedEntity,
} from '../../selection';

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
  id: string;
  schema: Field[];
  children: ReactElement | ReactElement[];
}

export const AnimationEditorContext = createContext<AnimationEditorData>(
  {} as AnimationEditorData,
);

export const AnimationEditorProvider: FC<AnimationEditorProviderProps> = ({
  id,
  schema,
  children,
}): ReactElement | null => {
  const history = useMemo(() => ({ assetId: id }), [id]);
  useHistoryHotkeys(history);

  const widget = useMemo(() => ({ fields: schema }), [schema]);
  const fields = useFields(
    { kind: 'asset', id, assetKind: Animation.assetName },
    widget,
    history,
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
      const parent = getParentState(inspectedEntity);
      if (!paths.length && parent && exists(parent)) {
        paths.push(parent);
      }
      setInspectedEntity(resolveSelection(paths.at(-1)));
      setEntitySelection({ paths });
    } else if (paths.length !== entitySelection.paths.length) {
      setEntitySelection({ paths });
    }
  }, [fields, entitySelection, inspectedEntity]);

  const inspectEntity = useCallback(
    (path?: string[]) => {
      const next = path ?? getParentState(inspectedEntity);
      if (!path && next) {
        setEntitySelection({ paths: [next] });
      }
      setInspectedEntity(resolveSelection(next));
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
