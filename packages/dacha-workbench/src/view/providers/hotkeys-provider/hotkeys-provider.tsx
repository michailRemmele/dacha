import {
  createContext,
  useEffect,
  useMemo,
  useRef,
  type FC,
  type PropsWithChildren,
} from 'react';

import { useEditor } from '../../hooks/use-editor';
import type { ClipboardCommands, HotkeysScope } from './hotkeys-scope';

type Hotkey = keyof ClipboardCommands | 'undo' | 'redo';

interface Hotkeys {
  register(scope: HotkeysScope): () => void;

  /** Block project Undo and Redo. Call the returned function to release this lock. */
  blockUndoRedo(): () => void;
}

export const HotkeysContext = createContext<Hotkeys>({
  register: () => (): void => {},
  blockUndoRedo: () => (): void => {},
});

const isEditingText = (element: Element | null): boolean => {
  if (element instanceof HTMLInputElement) {
    const editing =
      element.closest<HTMLElement>('[data-editing]')?.dataset.editing;
    if (editing !== undefined) {
      return editing === 'true' && !element.readOnly;
    }

    // A closed Select keeps focus on its empty search input.
    if (
      element.matches('[role="combobox"][aria-expanded="false"]') &&
      !element.value
    ) {
      return false;
    }

    return (
      !element.readOnly &&
      ['text', 'number', 'search', 'email', 'tel', 'url', 'password'].includes(
        element.type,
      )
    );
  }

  if (element instanceof HTMLTextAreaElement) {
    return !element.readOnly;
  }

  return element instanceof HTMLElement && element.isContentEditable;
};

export const HotkeysProvider: FC<PropsWithChildren> = ({ children }) => {
  const editor = useEditor();
  const scopes = useRef<HotkeysScope[]>([]);
  const historyLocks = useRef(0);

  const hotkeys = useMemo<Hotkeys>(
    () => ({
      register(scope) {
        if (scope.history === 'project') {
          scopes.current.unshift(scope);
        } else {
          scopes.current.push(scope);
        }

        return (): void => {
          scopes.current = scopes.current.filter((item) => item !== scope);
        };
      },

      blockUndoRedo() {
        historyLocks.current += 1;

        return (): void => {
          historyLocks.current -= 1;
        };
      },
    }),
    [],
  );

  useEffect(() => {
    // Chromium shares one text history across the document. Unlike execCommand,
    // webContents.undo/redo lets us cancel an edit targeting a previous field.
    const handleBeforeInput = (event: InputEvent): void => {
      if (
        (event.inputType === 'historyUndo' ||
          event.inputType === 'historyRedo') &&
        event.target !== document.activeElement
      ) {
        event.preventDefault();
      }
    };

    const handle =
      (key: Hotkey) =>
      (value?: string): void => {
        const element = document.activeElement;
        const isHistory = key === 'undo' || key === 'redo';
        if (
          isEditingText(element) ||
          (!isHistory && element?.matches('input, textarea'))
        ) {
          if (key === 'undo') {
            window.electron.undoText();
          } else if (key === 'redo') {
            window.electron.redoText();
          } else if (key === 'paste') {
            document.execCommand('insertText', false, value);
          } else {
            document.execCommand(key);
          }
          return;
        }

        const scope = scopes.current.at(-1);
        if (!scope) {
          return;
        }

        if (isHistory) {
          if (historyLocks.current === 0 && scope.history !== 'blocked') {
            editor[key](
              scope.history === 'project' ? undefined : scope.history,
            );
          }
          return;
        }

        scope.commands?.[key]();
      };

    document.addEventListener('beforeinput', handleBeforeInput);
    const unsubscribe = [
      window.electron.onUndo(handle('undo')),
      window.electron.onRedo(handle('redo')),
      window.electron.onCut(handle('cut')),
      window.electron.onCopy(handle('copy')),
      window.electron.onPaste(handle('paste')),
      window.electron.onDelete(handle('delete')),
    ];

    return (): void => {
      document.removeEventListener('beforeinput', handleBeforeInput);
      unsubscribe.forEach((remove) => remove());
    };
  }, [editor]);

  return (
    <HotkeysContext.Provider value={hotkeys}>
      {children}
    </HotkeysContext.Provider>
  );
};
