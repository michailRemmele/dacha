import {
  createContext,
  useState,
  type FC,
  type PropsWithChildren,
} from 'react';
import { Editor } from '../../../editor';

export const EditorContext = createContext<Editor | undefined>(undefined);

export const EditorProvider: FC<PropsWithChildren> = ({ children }) => {
  const [editor] = useState(
    () => new Editor(window.electron.getGameDefinition()),
  );

  return (
    <EditorContext.Provider value={editor}>{children}</EditorContext.Provider>
  );
};
