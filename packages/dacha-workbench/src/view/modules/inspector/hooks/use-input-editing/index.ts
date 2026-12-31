import {
  useContext,
  useState,
  type FocusEvent,
  type KeyboardEvent,
} from 'react';

import type { InputProps } from '../../../../../types/inputs';
import { ResetDraftContext } from '../../components/input-field';

import { useActiveInput } from '../use-active-input';

interface EditingProps {
  onMouseDownCapture(): void;
  onChangeCapture(): void;
  onKeyDown(event: KeyboardEvent<HTMLInputElement>): void;
  onBlur(event: FocusEvent<HTMLInputElement>): void;
  onPressEnter(): void;
  'data-editing'?: boolean;
}

/**
 * Keep focus on a single-line field after Enter accepts or Escape cancels its draft.
 * Clicking or typing resumes text editing.
 */
export const useInputEditing = ({
  onAccept,
  onBlur,
  onKeyDown,
}: Pick<InputProps, 'onAccept' | 'onBlur' | 'onKeyDown'>): EditingProps => {
  const draft = useActiveInput(onAccept);
  const resetDraft = useContext(ResetDraftContext);
  const [editing, setEditing] = useState(false);
  const startEditing = (): void => setEditing(true);

  return {
    'data-editing': onAccept ? editing : undefined,
    onMouseDownCapture: startEditing,
    onChangeCapture: (): void => {
      draft.start();
      startEditing();
    },
    onKeyDown: (event: KeyboardEvent<HTMLInputElement>): void => {
      onKeyDown?.(event);
      if (event.defaultPrevented || event.nativeEvent.isComposing) {
        return;
      }

      if (event.key === 'Escape' && editing && resetDraft) {
        event.preventDefault();
        event.stopPropagation();
        draft.discard();
        resetDraft();
        setEditing(false);
        return;
      }

      if (
        event.key.startsWith('Arrow') ||
        event.key === 'Home' ||
        event.key === 'End'
      ) {
        startEditing();
      }
    },
    onPressEnter: (): void => {
      draft.accept();
      setEditing(false);
    },
    onBlur: (event: FocusEvent<HTMLInputElement>): void => {
      draft.accept();
      setEditing(false);
      onBlur?.(event);
    },
  };
};
