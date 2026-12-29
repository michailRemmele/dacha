import { useEffect, useContext, useState } from 'react';

import { EventType } from '../../../events';
import { persistentStorage } from '../../../persistent-storage';
import { saveProject } from '../../../utils/save-project';
import { EngineContext } from '../../providers';
import { useEditor } from '../use-editor';

export function useUnsavedChanges(): boolean {
  const editor = useEditor();
  const world = useContext(EngineContext)?.world;
  const [unsaved, setUnsaved] = useState(false);

  useEffect(() => {
    const handleUnload = (): void => {
      persistentStorage.saveImmediately();
      window.electron.setUnsavedChanges(false);
    };

    window.addEventListener('beforeunload', handleUnload);
    const unsubscribe = editor.subscribe(() => setUnsaved(true), {
      gameOnly: true,
    });

    return (): void => {
      unsubscribe();
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [editor]);

  useEffect(() => {
    window.electron.setUnsavedChanges(unsaved);
  }, [unsaved]);

  useEffect(() => {
    if (!world) {
      return;
    }

    const handleBlur = (): void => {
      persistentStorage.saveImmediately();
      saveProject(editor, world);
    };
    const handleSaved = (): void => setUnsaved(false);

    window.addEventListener('blur', handleBlur);
    world.addEventListener(EventType.ProjectSaved, handleSaved);

    return (): void => {
      window.removeEventListener('blur', handleBlur);
      world.removeEventListener(EventType.ProjectSaved, handleSaved);
    };
  }, [world, editor]);

  return unsaved;
}
