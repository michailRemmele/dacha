export {};

declare global {
  interface Window {
    Dacha: typeof import('dacha');
    extension?: { default: { modules: Record<string, unknown>[] } };
    electron: {
      setUnsavedChanges: (unsavedChanges: boolean) => void;
      getGameDefinition: () => import('dacha').GameDefinition;
      triggerUndo: () => void;
      triggerRedo: () => void;
      openSettings: (type: string) => void;
      loadPersistentStorage: () => Record<string, unknown>;
    };
  }
}
