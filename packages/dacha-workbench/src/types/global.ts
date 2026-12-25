import type { Published } from '../project/types';
import type { GameDefinition } from 'dacha';
import type { Resource } from 'i18next';

import type { ThemePreference } from '../view/providers/theme-provider/types';
import '../events';

export interface Extension {
  events?: string[];
  locales?: Resource;
  modules?: unknown[];
}

export interface WorkbenchConfig {
  projectName: string;
  gameFile: string;
  assetsRoot: string;
  contextRoot: string;
  systems: string[];
  components: string[];
  behaviors: string[];
  assets: string[];
  widgets: string[];
  events: string;
  locales: string;
  libraries: string[];
  templates: {
    system: (name: string) => string;
    component: (name: string) => string;
    behavior: (name: string) => string;
    filterEffect?: (name: string) => string;
    shader?: (name: string) => string;
  };
  autoSave?: boolean;
  /** How often the project auto-saves, in seconds. */
  autoSaveInterval?: number;
  formatWidgetNames?: boolean;
}

export interface ElectronAPI {
  getGameDefinition: () => GameDefinition;
  getWorkbenchConfig: () => WorkbenchConfig;
  getPlatform: () => NodeJS.Platform;
  openAssetsDialog: (extensions?: string[]) => Promise<string | undefined>;
  openPathSelectionDialog: () => Promise<string | undefined>;
  saveGameDefinition: (game: Published<GameDefinition>) => void;
  setUnsavedChanges: (unsavedChanges: boolean) => void;
  triggerSave: () => void;
  triggerUndo: () => void;
  triggerRedo: () => void;
  undoText: () => void;
  redoText: () => void;
  triggerCut: () => void;
  triggerCopy: () => void;
  triggerPaste: () => void;
  triggerDelete: () => void;
  openSettings: (type: string) => void;
  toggleDebugLayer: (id: string, enabled: boolean) => void;
  switchTheme: (preference: ThemePreference) => void;
  quitApp: () => void;
  minimizeWindow: () => void;
  toggleMaximizeWindow: () => void;
  closeWindow: () => void;
  onWindowStateChanged: (
    callback: (isMaximized: boolean) => void,
  ) => () => void;
  onSave: (callback: () => void) => () => void;
  onSettings: (callback: (type: string) => void) => () => void;
  onSwitchTheme: (callback: (theme: ThemePreference) => void) => () => void;
  onUndo: (callback: () => void) => () => void;
  onRedo: (callback: () => void) => () => void;
  onCut: (callback: () => void) => () => void;
  onCopy: (callback: () => void) => () => void;
  onPaste: (callback: (value?: string) => void) => () => void;
  onDelete: (callback: () => void) => () => void;
  onToggleDebugLayer: (
    callback: (id: string, enabled: boolean) => void,
  ) => () => void;
  onExtensionBuildStart: (callback: () => void) => () => void;
  onExtensionBuildEnd: (callback: () => void) => () => void;
  onNeedsUpdate: (callback: () => void) => () => void;
  loadPersistentStorage: () => Record<string, unknown>;
  savePersistentStorage: (state: Record<string, unknown>) => void;
  createSystem: (name: string, filepath: string) => void;
  createComponent: (name: string, filepath: string) => void;
  createBehavior: (name: string, filepath: string, type?: string) => void;
}

declare global {
  interface Window {
    electron: ElectronAPI;
    React: typeof import('react');
    ReactDOM: typeof import('react-dom');
    antd: typeof import('antd');
    ReactI18next: typeof import('react-i18next');
    dayjs: typeof import('dayjs');
    i18next: typeof import('i18next').default;
    extension?: {
      default: {
        events: string[];
        locales: Resource;
        modules: unknown[];
      };
    };
    DachaWorkbench: typeof import('../index');
    Dacha: typeof import('dacha') & { events: typeof import('dacha/events') };
    PIXI: typeof import('pixi.js');
  }
}
