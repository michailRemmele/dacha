import { useContext, useLayoutEffect } from 'react';

import {
  HotkeysScopeContext,
  type EditorCommands,
} from '../../providers/hotkeys-provider';

/** Bind Cut, Copy, Paste and Delete to the current selection in this scope. */
export const useClipboardCommands = (commands: EditorCommands): void => {
  const scope = useContext(HotkeysScopeContext);

  useLayoutEffect(() => {
    if (scope.commands) {
      throw new Error(
        'Only one useEditorCommands registration is allowed per editor.',
      );
    }

    scope.commands = commands;

    return (): void => {
      if (scope.commands === commands) {
        delete scope.commands;
      }
    };
  }, [scope, commands]);
};
