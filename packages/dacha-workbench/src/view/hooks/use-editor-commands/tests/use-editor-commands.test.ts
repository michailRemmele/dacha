import { renderHook } from '@testing-library/react';

import { useEditorCommands } from '..';

test('registration outside an EditorWidget explains where the hook belongs', () => {
  expect(() => renderHook(() => useEditorCommands({}))).toThrow(
    /inside an EditorWidget/,
  );
});
