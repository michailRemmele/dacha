import {
  createContext,
  useContext,
  useLayoutEffect,
  useMemo,
  type FC,
  type PropsWithChildren,
} from 'react';

import type { HistoryContext } from '../../../editor';
import { HotkeysContext } from './hotkeys-provider';

/**
 * Pass handlers for the current selection to {@link useEditorCommands}.
 * Omit a handler or pass undefined to disable that command.
 * Your editor manages the clipboard contents.
 *
 * @category Commands
 */
export interface EditorCommands {
  /** Mark the selection for a move on paste. */
  cut?: (() => void) | undefined;
  /** Store a copy of the selection for later use. */
  copy?: (() => void) | undefined;
  /** Insert the clipboard contents at the current destination. */
  paste?: (() => void) | undefined;
  /** Remove the selection from the form. */
  delete?: (() => void) | undefined;
}

/** Route commands to the topmost scope. A closing editor blocks commands until it unmounts. */
export interface HotkeysScope {
  /** Read once per command. A blocked scope keeps commands out of the windows below it. */
  getTarget(): 'project' | 'blocked' | HistoryContext;
  commands?: EditorCommands;
}

export const HotkeysScopeContext = createContext<HotkeysScope>({
  getTarget: () => 'project',
});

/** Register a scope for this subtree. A dialog without a scope blocks commands below it. */
export const HotkeysScopeProvider: FC<
  PropsWithChildren<{ scope?: HotkeysScope }>
> = ({ scope, children }) => {
  const { register } = useContext(HotkeysContext);
  const current = useMemo<HotkeysScope>(
    () => scope ?? { getTarget: (): 'blocked' => 'blocked' },
    [scope],
  );

  useLayoutEffect(() => register(current), [current, register]);

  return (
    <HotkeysScopeContext.Provider value={current}>
      {children}
    </HotkeysScopeContext.Provider>
  );
};
