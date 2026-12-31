const path = require('path');
const webpack = require('webpack');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const { CleanWebpackPlugin } = require('clean-webpack-plugin');
const CopyWebpackPlugin = require('copy-webpack-plugin');
const TerserPlugin = require('terser-webpack-plugin');

const getEngineAliases = require('./get-engine-aliases');
const root = path.resolve(__dirname, '..');
const engine = path.resolve(root, '../dacha/src');
const baseConfig = require('./base')(engine);

const isDev = process.env.NODE_ENV === 'development';

module.exports = {
  ...baseConfig,

  // The app bundles these and republishes them as globals from src/vendor.ts.
  // Only extension bundles consume them as externals.
  externals: {},

  // Compile all runtime entry points from the same source tree so decorators
  // can read JSDoc and extensions share the app's single copy of the engine.
  resolve: {
    ...baseConfig.resolve,
    alias: {
      ...getEngineAliases(engine),
      'dacha-workbench$': path.resolve(root, 'src/index.ts'),
    },
  },

  entry: {
    app: path.resolve(root, 'src/app.tsx'),
  },

  output: {
    path: path.resolve(root, 'build'),
    filename: '[name].js',
    chunkFilename: 'app.[id].js',
  },

  devServer: {
    hot: true,
    static: {
      directory: path.join(root, 'public'),
    },
  },

  optimization: {
    minimize: !isDev,
    minimizer: [new TerserPlugin()],
  },

  plugins: [
    new webpack.NoEmitOnErrorsPlugin(),
    new webpack.DefinePlugin({
      'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV),
    }),
    isDev ? null : new CleanWebpackPlugin(),
    new HtmlWebpackPlugin({
      inject: true,
      template: path.resolve(root, 'public/index.html'),
      chunks: ['app'],
    }),
    isDev
      ? null
      : new CopyWebpackPlugin({
          patterns: [
            {
              from: path.join(root, 'public'),
              globOptions: {
                ignore: ['**/index.html'],
              },
            },
          ],
        }),
  ].filter(Boolean),
};
