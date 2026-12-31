import { renderHook } from '@testing-library/react';

import { useEditorWidget } from '..';

test('useEditorWidget explains when it is called outside an editor', () => {
  expect(() => renderHook(useEditorWidget)).toThrow(/inside an EditorWidget/);
});
