const path = require('path');

const getSystemTemplate = require('./script-templates/get-system-template');
const getComponentTemplate = require('./script-templates/get-component-template');
const getBehaviorTemplate = require('./script-templates/get-behavior-template');
const getFilterEffectTemplate = require('./script-templates/get-filter-effect-template');
const getShaderTemplate = require('./script-templates/get-shader-template');
const normalizePath = require('./utils/normilize-path');

const getWorkbenchConfig = () => {
  const config = require(path.resolve(process.env.EDITOR_CONFIG));

  if (typeof config.gameFile !== 'string' || !config.gameFile.trim()) {
    throw new Error('Workbench requires "gameFile" to be a non-empty path to the game JSON file.');
  }

  return {
    ...config,
    projectName: path.basename(process.cwd()),
    gameFile: normalizePath(config.gameFile),
    assetsRoot: normalizePath(config.assetsRoot),
    contextRoot: config.contextRoot ?? './src',
    systems: config.systems ?? [/\.system\.ts$/],
    components: config.components ?? [/\.component\.ts$/],
    assets: config.assets ?? [/\.asset\.ts$/],
    behaviors: config.behaviors ?? [/\.behavior\.ts$/],
    shaders: config.shaders ?? [/\.shader\.ts$/],
    filterEffects: config.filterEffects ?? [/\.filter-effect\.ts$/],
    widgets: config.widgets ?? [/\.widget\.(ts|js|tsx|jsx)$/],
    events: config.events ?? './src/events/index.ts',
    locales: config.locales ?? './src/locales/index.ts',
    libraries: config.libraries ?? [],
    formatWidgetNames: config.formatWidgetNames ?? true,
    templates: {
      system: config.templates?.system ?? getSystemTemplate,
      component: config.templates?.component ?? getComponentTemplate,
      behavior: config.templates?.behavior ?? getBehaviorTemplate,
      filterEffect: config.templates?.filterEffect ?? getFilterEffectTemplate,
      shader: config.templates?.shader ?? getShaderTemplate,
    },
  };
};

module.exports = getWorkbenchConfig;
