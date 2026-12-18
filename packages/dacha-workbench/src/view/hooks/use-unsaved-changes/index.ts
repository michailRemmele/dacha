import { useEffect, useContext, useRef, useState } from 'react';

import { EventType } from '../../../events';
import { useProject } from '../use-project';
import { useSaveProject } from '../use-save-project';
import { EngineContext } from '../../providers';
import { persistentStorage } from '../../../persistent-storage';

// Listens for project changes and notifies main process if there are any unsaved changes or not
export const useUnsavedChanges = (): boolean => {
  const context = useContext(EngineContext);

  const game = useProject((project) => project.game);
  const { save } = useSaveProject();

  const didMountRef = useRef(false);
  const unsavedChangesRef = useRef(false);
  const [unsavedChanges, setUnsavedChanges] = useState(false);

  useEffect(() => {
    if (game === undefined) {
      return;
    }
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }

    if (!unsavedChangesRef.current) {
      window.electron.setUnsavedChanges(true);
      unsavedChangesRef.current = true;
      setUnsavedChanges(true);
    }
  }, [game]);

  useEffect(() => {
    const handleUnload = (): void => {
      persistentStorage.saveImmediately();
      window.electron.setUnsavedChanges(false);
    };

    window.addEventListener('beforeunload', handleUnload);
    return (): void => window.removeEventListener('beforeunload', handleUnload);
  }, []);

  useEffect(() => {
    const handleBlur = (): void => {
      persistentStorage.saveImmediately();
      save();
    };

    window.addEventListener('blur', handleBlur);
    return (): void => window.removeEventListener('blur', handleBlur);
  }, []);

  useEffect(() => {
    if (!context) {
      return (): void => {};
    }

    const { world } = context;

    const handleGameStateUpdate = (): void => {
      if (unsavedChangesRef.current) {
        window.electron.setUnsavedChanges(false);
        unsavedChangesRef.current = false;
        setUnsavedChanges(false);
      }
    };

    world.addEventListener(EventType.SaveProject, handleGameStateUpdate);

    return (): void =>
      world.removeEventListener(EventType.SaveProject, handleGameStateUpdate);
  }, [context]);

  return unsavedChanges;
};
