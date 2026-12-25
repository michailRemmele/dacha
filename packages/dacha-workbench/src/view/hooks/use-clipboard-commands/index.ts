import { useContext, useLayoutEffect } from 'react';

import {
  HotkeysScopeContext,
  type ClipboardCommands,
} from '../../providers/hotkeys-provider';

/** Bind Cut, Copy, Paste and Delete to the current selection in this scope. */
export const useClipboardCommands = (commands: ClipboardCommands): void => {
  const scope = useContext(HotkeysScopeContext);

  useLayoutEffect(() => {
    scope.commands = commands;

    return (): void => {
      if (scope.commands === commands) {
        delete scope.commands;
      }
    };
  }, [scope, commands]);
};
