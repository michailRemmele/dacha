import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
  type ReactElement,
} from 'react';

import { EngineContext } from '../engine-provider';
import { useStore } from '../../hooks';
import { getSavedSelectedSceneId } from '../../../utils/get-saved-selected-scene-id';
import {
  getSavedEntitySelection,
  getSavedInspectedEntity,
  selectionKey,
  inspectedKey,
} from '../../../utils/get-saved-entity-selection';
import {
  EventType,
  type InspectEntityEvent,
  type SelectEntitiesEvent,
} from '../../../events';
import { persistentStorage } from '../../../persistent-storage';
import type { ExplorerRef } from '../../../project';
import { hasEntity, getSceneId } from '../../../project/selection/references';

export const InspectedEntityContext = createContext<ExplorerRef | undefined>(
  undefined,
);

export const EntitySelectionContext = createContext<ExplorerRef[]>([]);

export function EntityExplorerProvider({
  children,
}: PropsWithChildren): ReactElement {
  const { world } = useContext(EngineContext) ?? {};
  const { editor } = useStore();
  const [inspected, setInspected] = useState(() =>
    getSavedInspectedEntity(editor),
  );
  const [selection, setSelection] = useState(() =>
    getSavedEntitySelection(editor),
  );
  const current = useRef({
    inspected,
    selection,
    scene: getSavedSelectedSceneId(editor),
  });

  useEffect(() => {
    if (!world) {
      return;
    }

    const state = current.current;

    const inspect = (entity?: ExplorerRef): void => {
      const sceneId = getSceneId(entity);
      if (sceneId && sceneId !== state.scene) {
        state.scene = sceneId;
        persistentStorage.set('selectedScene', sceneId);
        world.dispatchEvent(EventType.SelectScene, { sceneId });
      }

      state.inspected = entity;
      setInspected(entity);
      persistentStorage.set(inspectedKey, entity);
      world.dispatchEvent(EventType.InspectedEntityChange, { entity });
    };

    const select = (entities: ExplorerRef[]): void => {
      state.selection = entities;
      setSelection(entities);
      persistentStorage.set(selectionKey, entities);
      world.dispatchEvent(EventType.SelectEntitiesChange, { entities });
    };

    const isValid = (ref: ExplorerRef): boolean =>
      hasEntity(editor.getSnapshot(), ref);

    const handleInspect = ({ entity }: InspectEntityEvent): void =>
      inspect(entity && isValid(entity) ? entity : undefined);

    const handleSelect = ({ entities }: SelectEntitiesEvent): void =>
      select(entities.filter(isValid));

    world.addEventListener(EventType.InspectEntity, handleInspect);
    world.addEventListener(EventType.SelectEntities, handleSelect);

    const unsubscribe = editor.subscribe(() => {
      if (state.scene && !editor.getSnapshot().scenes.find(state.scene)) {
        state.scene = undefined;
        persistentStorage.set('selectedScene', undefined);
        world.dispatchEvent(EventType.SelectScene, { sceneId: undefined });
      }

      const remaining = state.selection.filter(isValid);
      if (remaining.length !== state.selection.length) {
        select(remaining);
      }

      if (state.inspected && !isValid(state.inspected)) {
        inspect(undefined);
      }
    });

    return (): void => {
      unsubscribe();
      world.removeEventListener(EventType.InspectEntity, handleInspect);
      world.removeEventListener(EventType.SelectEntities, handleSelect);
    };
  }, [editor, world]);

  return (
    <EntitySelectionContext.Provider value={selection}>
      <InspectedEntityContext.Provider value={inspected}>
        {children}
      </InspectedEntityContext.Provider>
    </EntitySelectionContext.Provider>
  );
}
