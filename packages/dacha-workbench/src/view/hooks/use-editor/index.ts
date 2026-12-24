import { useContext } from 'react';
import { EditorContext } from '../../providers/editor-provider/editor-provider';
import type { Editor } from '../../../editor';

export function useEditor(): Editor {
  const editor = useContext(EditorContext);
  if (!editor) {
    throw new Error('Missing EditorProvider');
  }
  return editor;
}
