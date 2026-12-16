import { useContext, useCallback, useRef } from 'react';
import type { ReferenceWalker } from 'dacha';

import type { Command, GetStateFn } from '../../../store/types';

export type { Command, GetStateFn } from '../../../store/types';

import { executeThunk } from './execute-thunk';
import { useInspectorConfig } from '../use-inspector-config';
import { useStore } from '../use-store';
import { CommandScopeContext, SchemasContext } from '../../providers';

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
        executeThunk(
          store,
          scope,
          commandOrThunkFn,
          context.current,
          inspectorConfigRef.current.path,
          inspectorConfigRef.current.actor,
        );
        return;
      }

      const { isEffect, ...payload } = commandOrThunkFn;
      const commands = inspectorConfigRef.current.toStoreCommands(payload);
      store.dispatch({ scope, commands, isEffect });
    },
    [scope, store],
  );

  return { dispatch };
};
