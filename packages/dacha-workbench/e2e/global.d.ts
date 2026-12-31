export {};

declare global {
  interface Window {
    Dacha: typeof import('dacha');
    extension?: { default: { modules: Record<string, unknown>[] } };
    electron: {
      setUnsavedChanges: (unsavedChanges: boolean) => void;
      getGameDefinition: () => import('dacha').GameDefinition;
      onUndo: (callback: () => void) => () => void;
      triggerUndo: () => void;
      triggerPaste: () => void;
      triggerRedo: () => void;
      triggerSave: () => void;
      openSettings: (type: string) => void;
      loadPersistentStorage: () => Record<string, unknown>;
    };
  }
}
