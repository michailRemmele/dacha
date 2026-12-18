import React, {
  useState,
  useLayoutEffect,
  useContext,
  FC,
  ReactElement,
} from 'react';

import type { Editor } from '../../../editor';
import { ROOT_SCOPE } from '../../../consts/scopes';

import { HotkeysContext, HotkeysScopeContext } from '../hotkeys-provider';
import { CommandContext } from './command-provider';

interface CommandScopeProps {
  name?: string;
  children: ReactElement | ReactElement[];
}

export const CommandScopeContext = React.createContext<
  Pick<Editor, 'execute'> | undefined
>(undefined);

export const CommandScopeProvider: FC<CommandScopeProps> = ({
  name = ROOT_SCOPE,
  children,
}): ReactElement => {
  const { store } = useContext(CommandContext);
  const hotkeysScope = useContext(HotkeysScopeContext);
  const { addHotkeyListener, removeHotkeyListener } =
    useContext(HotkeysContext);

  const [modal, setModal] = useState<ReturnType<Editor['openScope']>>();
  const { editor } = store;

  useLayoutEffect(() => {
    if (name === ROOT_SCOPE) {
      return;
    }
    const scope = editor.openScope();
    setModal(scope);
    return scope.close;
  }, [name, editor]);

  const history = name === ROOT_SCOPE ? editor : modal;
  useLayoutEffect(() => {
    if (!history) {
      return;
    }
    const undo = (): void => history.undo();
    const redo = (): void => history.redo();
    addHotkeyListener(hotkeysScope, 'undo', undo);
    addHotkeyListener(hotkeysScope, 'redo', redo);
    return (): void => {
      removeHotkeyListener(hotkeysScope, 'undo', undo);
      removeHotkeyListener(hotkeysScope, 'redo', redo);
    };
  }, [history, hotkeysScope, addHotkeyListener, removeHotkeyListener]);

  return (
    <CommandScopeContext.Provider value={history}>
      {history && children}
    </CommandScopeContext.Provider>
  );
};
