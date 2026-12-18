import { useContext } from 'react';
import { CommandContext } from '../../providers/command-provider/command-provider';
import type { Editor } from '../../../editor';

export function useEditor(): Editor {
  return useContext(CommandContext).store.editor;
}
