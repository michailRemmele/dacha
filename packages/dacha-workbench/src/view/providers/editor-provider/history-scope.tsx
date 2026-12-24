import React, {
  useState,
  useLayoutEffect,
  useContext,
  FC,
  ReactElement,
} from 'react';

import type { Editor } from '../../../editor';

import { HotkeysContext, HotkeysScopeContext } from '../hotkeys-provider';
import { useEditor } from '../../hooks/use-editor';

interface HistoryScopeProps {
  children: ReactElement | ReactElement[];
}

export const HistoryScopeContext = React.createContext<
  Pick<Editor, 'execute'> | undefined
>(undefined);

/**
 * The root uses the document history. Mount another provider only for a
 * nested editor that owns its own history, independently of hotkey routing.
 */
export const HistoryScopeProvider: FC<HistoryScopeProps> = ({
  children,
}): ReactElement => {
  const editor = useEditor();
  const parent = useContext(HistoryScopeContext);
  const hotkeysScope = useContext(HotkeysScopeContext);
  const { addHotkeyListener, removeHotkeyListener } =
    useContext(HotkeysContext);

  const [modal, setModal] = useState<ReturnType<Editor['openScope']>>();

  useLayoutEffect(() => {
    if (!parent) {
      return;
    }
    const scope = editor.openScope();
    setModal(scope);
    return scope.close;
  }, [parent, editor]);

  const history = parent ? modal : editor;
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
    <HistoryScopeContext.Provider value={history}>
      {history && children}
    </HistoryScopeContext.Provider>
  );
};
