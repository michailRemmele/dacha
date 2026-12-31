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

export interface ClipboardCommands {
  cut(): void;
  copy(): void;
  paste(): void;
  delete(): void;
}

export interface HotkeysScope {
  /** Read once per command. A blocked scope keeps commands out of the windows below it. */
  getTarget(): 'project' | 'blocked' | HistoryContext;
  commands?: ClipboardCommands;
}

export const HotkeysScopeContext = createContext<HotkeysScope>({
  getTarget: () => 'project',
});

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
