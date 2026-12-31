import {
  createContext,
  useContext,
  useMemo,
  useState,
  type FC,
  type PropsWithChildren,
} from 'react';
import { Animation, type Field } from 'dacha';
import type { StateConfig } from 'dacha/animation';

import type { Fields } from '../../../../../../../../../editor/widget-fields';
import { HotkeysScopeContext } from '../../../../../../../../providers/hotkeys-provider';
import { useFields } from '../../../../../../hooks/use-fields';
import { getByPath } from '../../../../../../../../../utils/get-by-path';
import {
  useAnimationCommands,
  type AnimationCommands,
} from '../../hooks/use-animation-commands';
import {
  getFramesPath,
  getParentState,
  resolveSelection,
  type InspectedEntity,
} from '../../selection';

interface AnimationEditorData {
  fields: Fields;
  inspectedEntity?: InspectedEntity;
  inspectEntity(path?: string[]): void;
  selectEntities(paths: string[][]): void;
  selectedPaths: string[][];
  framesPath?: string[];
  commands: AnimationCommands;
}

export const AnimationEditorContext = createContext<AnimationEditorData>(
  {} as AnimationEditorData,
);

export const AnimationEditorProvider: FC<
  PropsWithChildren<{ assetId: string; schema: Field[] }>
> = ({ assetId, schema, children }) => {
  const target = useContext(HotkeysScopeContext).getTarget();
  if (typeof target === 'string') {
    throw new Error('Animation Editor requires an asset scope');
  }

  const widget = useMemo(() => ({ fields: schema }), [schema]);
  const fields = useFields(
    { kind: 'asset', id: assetId, assetKind: Animation.assetName },
    widget,
    target,
  );

  return fields ? (
    <AnimationSession fields={fields}>{children}</AnimationSession>
  ) : null;
};

const AnimationSession: FC<PropsWithChildren<{ fields: Fields }>> = ({
  fields,
  children,
}) => {
  const [inspectedEntity, setInspectedEntity] = useState<InspectedEntity>();
  const [selectedPaths, selectEntities] = useState<string[][]>([]);

  const exists = (path: string[]): boolean =>
    getByPath(fields.values, path) !== undefined;
  const remaining = selectedPaths.filter(exists);

  if (inspectedEntity && !exists(inspectedEntity.path)) {
    if (!remaining.length) {
      const { statePath, substatePath } = inspectedEntity;
      if (substatePath && exists(substatePath)) {
        remaining.push(substatePath);
      } else if (exists(statePath)) {
        remaining.push(statePath);
      }
    }

    setInspectedEntity(resolveSelection(remaining.at(-1)));
    selectEntities(remaining);
  } else if (remaining.length !== selectedPaths.length) {
    selectEntities(remaining);
  }

  const inspectEntity = (path?: string[]): void => {
    const next = path ?? getParentState(inspectedEntity);
    if (!path && next) {
      selectEntities([next]);
    }
    setInspectedEntity(resolveSelection(next));
  };

  const statePath = inspectedEntity?.statePath;
  const state =
    statePath &&
    (getByPath(fields.values, statePath) as StateConfig | undefined);
  const framesPath = getFramesPath(
    state,
    statePath,
    inspectedEntity?.substatePath,
  );
  const commands = useAnimationCommands(
    fields,
    selectedPaths,
    inspectedEntity,
    framesPath,
  );

  return (
    <AnimationEditorContext.Provider
      value={{
        fields,
        inspectedEntity,
        inspectEntity,
        selectEntities,
        selectedPaths,
        framesPath,
        commands,
      }}
    >
      {children}
    </AnimationEditorContext.Provider>
  );
};
