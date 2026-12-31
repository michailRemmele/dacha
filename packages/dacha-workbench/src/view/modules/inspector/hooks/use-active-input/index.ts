import { createContext, useContext, useLayoutEffect, useRef } from 'react';

/** One opening tracks its active Workbench input, including a picker in a portal. */
export interface EditorInput {
  canEdit(): boolean;
  active?: { current: () => void };
}

export const EditorInputContext = createContext<EditorInput | undefined>(
  undefined,
);

interface InputActions {
  start(): void;
  accept(): void;
  discard(): void;
}

/** Let close finish the active built-in input without blurring arbitrary game controls. */
export const useActiveInput = (onAccept?: () => void): InputActions => {
  const editor = useContext(EditorInputContext);

  const discard = (): void => {
    if (editor?.active === input) {
      delete editor.active;
    }
  };

  const accept = (): void => {
    if (editor && (editor.active !== input || !editor.canEdit())) {
      return;
    }

    discard();
    onAccept?.();
  };

  const input = useRef(accept);
  useLayoutEffect(() => {
    input.current = accept;
  });

  useLayoutEffect(() => discard, [editor]);

  return {
    start(): void {
      if (editor && onAccept) {
        editor.active = input;
      }
    },
    accept,
    discard,
  };
};
