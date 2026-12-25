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
  readonly history: 'project' | 'blocked' | HistoryContext;
  commands?: ClipboardCommands;
}

export const HotkeysScopeContext = createContext<HotkeysScope>({
  history: 'project',
});

export const HotkeysScopeProvider: FC<
  PropsWithChildren<Pick<HotkeysScope, 'history'>>
> = ({ history, children }) => {
  const { register } = useContext(HotkeysContext);
  const scope = useMemo<HotkeysScope>(() => ({ history }), [history]);

  useLayoutEffect(() => register(scope), [scope, register]);

  return (
    <HotkeysScopeContext.Provider value={scope}>
      {children}
    </HotkeysScopeContext.Provider>
  );
};
