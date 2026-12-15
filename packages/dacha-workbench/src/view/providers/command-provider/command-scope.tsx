import React, { useLayoutEffect, useContext, FC, ReactElement } from 'react';

import { ROOT_SCOPE } from '../../../consts/scopes';

import { HotkeysContext, HotkeysScopeContext } from '../hotkeys-provider';
import { CommandContext } from './command-provider';

interface CommandScopeProps {
  name?: string;
  children: ReactElement | ReactElement[];
}

export const CommandScopeContext = React.createContext<string>(ROOT_SCOPE);

export const CommandScopeProvider: FC<CommandScopeProps> = ({
  name = ROOT_SCOPE,
  children,
}): ReactElement => {
  const { store } = useContext(CommandContext);
  const hotkeysScope = useContext(HotkeysScopeContext);
  const { addHotkeyListener, removeHotkeyListener } = useContext(HotkeysContext);

  useLayoutEffect(() => {
    const close = name === ROOT_SCOPE ? undefined : store.openScope(name);
    const undo = (): void => store.undo({ scope: name });
    const redo = (): void => store.redo({ scope: name });
    addHotkeyListener(hotkeysScope, 'undo', undo);
    addHotkeyListener(hotkeysScope, 'redo', redo);
    return (): void => {
      removeHotkeyListener(hotkeysScope, 'undo', undo);
      removeHotkeyListener(hotkeysScope, 'redo', redo);
      close?.();
    };
  }, [name, store, hotkeysScope, addHotkeyListener, removeHotkeyListener]);

  return (
    <CommandScopeContext.Provider value={name}>
      {children}
    </CommandScopeContext.Provider>
  );
};
