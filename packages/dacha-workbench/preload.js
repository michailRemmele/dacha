const { contextBridge, ipcRenderer } = require('electron');

const MESSAGES = require('./electron/messages');
const getWorkbenchConfig = require('./electron/get-workbench-config');
const {
  saveGameDefinition,
  getGameDefinition,
} = require('./electron/game-file');
const {
  savePersistentStorage,
  loadPersistentStorage,
} = require('./electron/persistent-storage');
const createSystem = require('./electron/script-templates/create-system');
const createComponent = require('./electron/script-templates/create-component');
const createBehavior = require('./electron/script-templates/create-behavior');

const workbenchConfig = getWorkbenchConfig();

contextBridge.exposeInMainWorld('electron', {
  getWorkbenchConfig: () => workbenchConfig,
  getPlatform: () => process.platform,
  getGameDefinition,
  saveGameDefinition,
  loadPersistentStorage,
  savePersistentStorage,
  createSystem: createSystem(workbenchConfig),
  createComponent: createComponent(workbenchConfig),
  createBehavior: createBehavior(workbenchConfig),
  openAssetsDialog: (extensions) =>
    ipcRenderer.invoke(MESSAGES.ASSETS_DIALOG, extensions),
  openPathSelectionDialog: () => ipcRenderer.invoke(MESSAGES.PATH_DIALOG),
  setUnsavedChanges: (unsavedChanges) => {
    ipcRenderer.send(MESSAGES.SET_UNSAVED_CHANGES, unsavedChanges);
  },
  triggerSave: () => ipcRenderer.send(MESSAGES.SAVE),
  triggerUndo: () => ipcRenderer.send(MESSAGES.UNDO),
  triggerRedo: () => ipcRenderer.send(MESSAGES.REDO),
  undoText: () => ipcRenderer.send(MESSAGES.UNDO_TEXT),
  redoText: () => ipcRenderer.send(MESSAGES.REDO_TEXT),
  triggerCut: () => ipcRenderer.send(MESSAGES.CUT),
  triggerCopy: () => ipcRenderer.send(MESSAGES.COPY),
  triggerPaste: () => ipcRenderer.send(MESSAGES.PASTE),
  triggerDelete: () => ipcRenderer.send(MESSAGES.DELETE),
  openSettings: (type) => ipcRenderer.send(MESSAGES.SETTINGS, type),
  toggleDebugLayer: (id, enabled) =>
    ipcRenderer.send(MESSAGES.TOGGLE_DEBUG_LAYER, id, enabled),
  switchTheme: (preference) =>
    ipcRenderer.send(MESSAGES.SWITCH_THEME, preference),
  quitApp: () => ipcRenderer.send(MESSAGES.QUIT_APP),
  minimizeWindow: () => ipcRenderer.send(MESSAGES.WINDOW_MINIMIZE),
  toggleMaximizeWindow: () =>
    ipcRenderer.send(MESSAGES.WINDOW_MAXIMIZE_TOGGLE),
  closeWindow: () => ipcRenderer.send(MESSAGES.WINDOW_CLOSE),
  onWindowStateChanged: (callback) => {
    const handler = (_, isMaximized) => callback(isMaximized);
    ipcRenderer.on(MESSAGES.WINDOW_STATE_CHANGED, handler);
    return () => ipcRenderer.removeListener(MESSAGES.WINDOW_STATE_CHANGED, handler);
  },
  onSave: (callback) => {
    ipcRenderer.on(MESSAGES.SAVE, callback);
    return () => ipcRenderer.removeListener(MESSAGES.SAVE, callback);
  },
  onSettings: (callback) => {
    const handler = (_, ...args) => callback(...args);
    ipcRenderer.on(MESSAGES.SETTINGS, handler);
    return () => ipcRenderer.removeListener(MESSAGES.SETTINGS, handler);
  },
  onSwitchTheme: (callback) => {
    const handler = (_, ...args) => callback(...args);
    ipcRenderer.on(MESSAGES.SWITCH_THEME, handler);
    return () => ipcRenderer.removeListener(MESSAGES.SWITCH_THEME, handler);
  },
  onUndo: (callback) => {
    ipcRenderer.on(MESSAGES.UNDO, callback);
    return () => ipcRenderer.removeListener(MESSAGES.UNDO, callback);
  },
  onRedo: (callback) => {
    ipcRenderer.on(MESSAGES.REDO, callback);
    return () => ipcRenderer.removeListener(MESSAGES.REDO, callback);
  },
  onCut: (callback) => {
    ipcRenderer.on(MESSAGES.CUT, callback);
    return () => ipcRenderer.removeListener(MESSAGES.CUT, callback);
  },
  onCopy: (callback) => {
    ipcRenderer.on(MESSAGES.COPY, callback);
    return () => ipcRenderer.removeListener(MESSAGES.COPY, callback);
  },
  onPaste: (callback) => {
    const handler = (_, ...args) => callback(...args);
    ipcRenderer.on(MESSAGES.PASTE, handler);
    return () => ipcRenderer.removeListener(MESSAGES.PASTE, handler);
  },
  onDelete: (callback) => {
    ipcRenderer.on(MESSAGES.DELETE, callback);
    return () => ipcRenderer.removeListener(MESSAGES.DELETE, callback);
  },
  onToggleDebugLayer: (callback) => {
    const handler = (_, ...args) => callback(...args);
    ipcRenderer.on(MESSAGES.TOGGLE_DEBUG_LAYER, handler);
    return () =>
      ipcRenderer.removeListener(MESSAGES.TOGGLE_DEBUG_LAYER, handler);
  },
  onExtensionBuildStart: (callback) => {
    ipcRenderer.on(MESSAGES.EXTENSION_BUILD_START, callback);
    return () =>
      ipcRenderer.removeListener(MESSAGES.EXTENSION_BUILD_START, callback);
  },
  onExtensionBuildEnd: (callback) => {
    ipcRenderer.on(MESSAGES.EXTENSION_BUILD_END, callback);
    return () =>
      ipcRenderer.removeListener(MESSAGES.EXTENSION_BUILD_END, callback);
  },
  onNeedsUpdate: (callback) => {
    ipcRenderer.on(MESSAGES.NEEDS_UPDATE, callback);
    return () => ipcRenderer.removeListener(MESSAGES.NEEDS_UPDATE, callback);
  },
});
