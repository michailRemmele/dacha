const path = require('node:path');
const webpack = require('webpack');
const VirtualModulesPlugin = require('webpack-virtual-modules');

const getExtensionEntry = require('./get-extension-entry');
const baseConfig = require('./base')();

const SHARED_MODULES = {
  'dacha-workbench': ['DachaWorkbench'],
  dacha: ['Dacha'],
  'dacha/events': ['Dacha', 'events'],
  'pixi.js': ['PIXI'],
};

module.exports = (config, projectRoot) => {
  const entry = path.resolve(projectRoot, 'extension-entry.ts');

  return {
    ...baseConfig,

    entry: {
      extension: entry,
    },

    output: {
      libraryTarget: 'umd',
      library: '[name]',
      chunkFilename: 'extension.[id].js',
    },

    optimization: {
      sideEffects: false,
    },

    externals: [
      baseConfig.externals,
      function sharedModules({ request }, callback) {
        const root = SHARED_MODULES[request];
        if (!root) {
          return callback();
        }
        return callback(null, {
          commonjs: request,
          commonjs2: request,
          amd: request,
          root,
        });
      },
    ],

    plugins: [
      new webpack.DefinePlugin({
        'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV),
      }),
      new VirtualModulesPlugin({
        [entry]: getExtensionEntry(config, projectRoot),
      }),
    ],
  };
};
