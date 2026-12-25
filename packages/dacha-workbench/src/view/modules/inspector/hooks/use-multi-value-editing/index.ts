import { useState } from 'react';
import type { SelectProps } from 'antd';

import type { MultiTextInputProps } from '../../../../../types/inputs';

type EditingProps = Omit<
  MultiTextInputProps,
  'defaultValue' | 'onSelect' | 'onAccept'
> &
  Pick<SelectProps<string[]>, 'showSearch' | 'onInputKeyDown' | 'onSelect'> & {
    'data-editing': boolean;
  };

/**
 * Keep Undo in the search text until the user adds or removes a value.
 * The list can stay open and focused after the change is committed.
 */
export const useMultiValueEditing = ({
  onChange,
  onAccept,
  onBlur,
  defaultValue,
  onSelect,
  ...props
}: MultiTextInputProps): EditingProps => {
  const [draft, setDraft] = useState<string>();
  const clearDraft = (): void => setDraft(undefined);

  return {
    ...props,
    'data-editing': draft !== undefined,
    showSearch: {
      searchValue: draft ?? '',
      onSearch: (text): void => {
        // Clearing the search after a token separator must not start a new draft.
        setDraft((current) =>
          current === undefined && !text ? undefined : text,
        );
      },
    },
    onInputKeyDown: (event): void => {
      if (
        event.key === 'Escape' &&
        draft !== undefined &&
        !event.nativeEvent.isComposing
      ) {
        clearDraft();
        if (event.currentTarget.getAttribute('aria-expanded') === 'false') {
          event.stopPropagation();
        }
      }
    },
    // Selecting an existing tag clears the text without changing the array.
    onSelect: clearDraft,
    onChange: (values): void => {
      clearDraft();
      onChange?.(values);
      onAccept?.();
    },
    onBlur: (event): void => {
      clearDraft();
      onBlur?.(event);
    },
  };
};
