import { WorldSystem, RendererAPI } from 'dacha';
import type { World, WorldSystemOptions, Time } from 'dacha';
import * as Events from 'dacha/events';

import { widgetRegistry } from '../../../hocs/widget-registry';
import { EventType } from '../../../events';
import type { Editor } from '../../../editor';
import type { WorkbenchConfig, Extension } from '../../../types/global';
import { globalOptionsSchema } from '../../../view/modules/inspector/widgets';
import { reconcileConfig } from '../../../schema';
import {
  collectSchemas,
  type CollectedSchemas,
  type SchemaEntry,
} from '../../../schema/collect-schemas';
import type { WidgetSchema } from '../../../types/widget-schema';
import { saveProject } from '../../../utils/save-project';

const DEFAULT_AUTO_SAVE_INTERVAL = 10;

interface ProjectLoaderDependencies {
  editor: Editor;
}

export class ProjectLoader extends WorldSystem {
  private world: World;
  private time: Time;
  private workbenchConfig: WorkbenchConfig;
  private editor: Editor;
  private unsubscribeSave: () => void;
  private unsubscribeUpdate: () => void;

  private extensionScript?: HTMLScriptElement;

  private autoSaveInterval: number;

  constructor(
    options: WorldSystemOptions,
    dependencies?: ProjectLoaderDependencies,
  ) {
    super();

    this.world = options.world;
    this.time = options.time;
    this.workbenchConfig = window.electron.getWorkbenchConfig();
    if (!dependencies) {
      throw new Error('ProjectLoader requires an editor.');
    }
    this.editor = dependencies.editor;
    this.world.data.editor = this.editor;

    this.autoSaveInterval =
      this.workbenchConfig.autoSaveInterval ?? DEFAULT_AUTO_SAVE_INTERVAL;

    this.unsubscribeSave = window.electron.onSave(() => {
      saveProject(this.editor, this.world);
    });

    this.unsubscribeUpdate = window.electron.onNeedsUpdate(() => {
      this.extensionScript?.remove();
      widgetRegistry.clear();
      window.extension = undefined;
      void this.loadExtension();
    });
  }

  onWorldDestroy(): void {
    this.unsubscribeSave();
    this.unsubscribeUpdate();
    this.extensionScript?.remove();
    this.extensionScript = undefined;
  }

  onWorldLoad(): Promise<void> {
    return this.loadExtension();
  }

  private async loadExtension(): Promise<void> {
    const updating = this.extensionScript !== undefined;
    const script = document.createElement('script');
    script.src = './extension.js';
    this.extensionScript = script;

    await new Promise<void>((resolve) => {
      script.onload = (): void => resolve();
      script.onerror = (): void => {
        console.warn('Error while loading bundle: ' + script.src);
        resolve();
      };
      document.body.appendChild(script);
    });

    if (this.extensionScript !== script) {
      return;
    }

    this.applyExtension(window.extension?.default ?? {});
    if (updating) {
      this.world.dispatchEvent(EventType.ExtensionUpdated);
    }
  }

  private applyExtension(extension: Extension): void {
    const { events = [], locales = {}, modules = [] } = extension;

    const schemas = collectSchemas(modules);
    this.reconcileGameDefinition(schemas);

    this.world.data.extension = {
      events: [...events, ...Object.values(Events)],
      locales,
    };
    this.world.data.schemas = schemas;

    const rendererApi = this.world.systemApi.get(RendererAPI);
    rendererApi.reloadShaders(schemas.shaders.map((entry) => entry.class));
  }

  private reconcileGameDefinition(schemas: CollectedSchemas): void {
    const toMap = (entries: SchemaEntry[]): Record<string, WidgetSchema> =>
      Object.fromEntries(entries.map((entry) => [entry.name, entry.schema]));

    const fixes = reconcileConfig(this.editor.getSnapshot().game, {
      components: toMap(schemas.components),
      systems: toMap(schemas.systems),
      globalOptions: globalOptionsSchema,
      scripts: {
        behavior: toMap(schemas.behaviors),
        shader: toMap(schemas.shaders),
        filterEffect: toMap(schemas.filterEffects),
      },
      assets: toMap(schemas.assets),
    });

    this.editor.reconcile(fixes);
  }

  update(): void {
    if (!this.workbenchConfig.autoSave) {
      return;
    }

    this.autoSaveInterval -= this.time.deltaTime;
    if (this.autoSaveInterval <= 0) {
      saveProject(this.editor, this.world);
      this.autoSaveInterval =
        this.workbenchConfig.autoSaveInterval ?? DEFAULT_AUTO_SAVE_INTERVAL;
    }
  }
}

ProjectLoader.systemName = 'ProjectLoader';
