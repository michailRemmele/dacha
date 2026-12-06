import { useContext, useCallback, useRef } from 'react';
import type { ReferenceWalker } from 'dacha';

import { useInspectorConfig } from '../use-inspector-config';
import { useStore } from '../use-store';
import { CommandScopeContext, SchemasContext } from '../../providers';

export interface DispatchOptions {
  isEffect?: boolean;
}

export interface Command {
  command: string;
  options: unknown;
  isEffect?: boolean;
}

export type GetStateFn = (path: string[]) => unknown;

export interface CommandContext {
  walker: ReferenceWalker;
}

export type ThunkFn = (
  dispatch: DispatchFn,
  getState: GetStateFn,
  context: CommandContext,
) => void;
export type DispatchFn = (commandOrThunkFn: Command | ThunkFn) => void;

export type UseCommanderHook = () => {
  dispatch: DispatchFn;
};

export const useCommander: UseCommanderHook = () => {
  const scope = useContext(CommandScopeContext);

  const store = useStore();

  const inspectorConfig = useInspectorConfig();
  const inspectorConfigRef = useRef(inspectorConfig);
  inspectorConfigRef.current = inspectorConfig;

  const { walker } = useContext(SchemasContext);

  const context = useRef<CommandContext>({ walker });
  context.current = { walker };

  const dispatch = useCallback<DispatchFn>(
    (commandOrThunkFn) => {
      if (typeof commandOrThunkFn === 'function') {
        store.batch(() =>
          commandOrThunkFn(
            dispatch,
            (path) => inspectorConfigRef.current.get(path),
            context.current,
          ),
        );
        return;
      }

      const commands =
        inspectorConfigRef.current.toStoreCommands(commandOrThunkFn);
      store.batch(() => {
        for (const command of commands) store.dispatch({ scope, ...command });
      });
    },
    [scope, store],
  );

  return { dispatch };
};
